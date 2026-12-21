<?php

namespace Tests\Unit;

use App\Auth\PassportClientRepository;
use App\Http\Middleware\VerifyCsrfToken;
use App\User;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Session\TokenMismatchException;
use Laravel\Passport\Client;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\Passport;
use Mockery;
use Tests\CreatesApplication;

class Laravel13CompatibilityTest extends TestCase
{
    use CreatesApplication;

    public function test_existing_and_new_client_secrets_authenticate_without_rewriting_credentials(): void
    {
        $client = Passport::client();
        $client->setRawAttributes(['id' => 7, 'secret' => 'existing-client-secret', 'revoked' => false], true);
        $clients = Mockery::mock(ClientRepository::class);
        $clients->shouldReceive('findActive')->with('7')->andReturn($client);
        $clients->shouldReceive('findActive')->with('revoked')->andReturnNull();
        $bridge = new PassportClientRepository($clients, $this->app['hash']);

        $this->assertTrue($bridge->validateClient('7', 'existing-client-secret', 'password'));
        $this->assertFalse($bridge->validateClient('7', 'wrong-secret', 'password'));
        $this->assertFalse($bridge->validateClient('7', null, 'password'));
        $this->assertFalse($bridge->validateClient('revoked', 'existing-client-secret', 'password'));
        $this->assertSame('existing-client-secret', $client->getRawOriginal('secret'));

        $client->secret = 'new-client-secret';
        $hash = $client->secret;
        $this->assertNotSame('new-client-secret', $hash);
        $this->assertTrue($bridge->validateClient('7', 'new-client-secret', 'password'));
        $this->assertFalse($bridge->validateClient('7', $hash, 'password'));
        $this->assertFalse($bridge->validateClient('7', 'wrong-secret', 'password'));
        $this->assertSame($hash, $client->secret);
        $this->assertInstanceOf(PassportClientRepository::class, $this->app->make(\Laravel\Passport\Bridge\ClientRepository::class));
    }

    public function test_existing_oauth_routes_integer_ids_and_consent_view_remain_available(): void
    {
        $this->assertFalse(Passport::$clientUuids);
        $this->assertTrue(Passport::client()->getIncrementing());
        $this->assertTrue(Passport::$passwordGrantEnabled);
        foreach (['token', 'token.refresh', 'authorizations.authorize', 'authorizations.approve',
            'authorizations.deny', 'clients.index', 'clients.store', 'clients.update', 'clients.destroy',
            'tokens.index', 'tokens.destroy', 'scopes.index', 'personal.tokens.index',
            'personal.tokens.store', 'personal.tokens.destroy'] as $name) {
            $this->assertNotNull($this->app['router']->getRoutes()->getByName('passport.'.$name), $name);
        }

        $client = new Client(['name' => 'Existing application']);
        $user = new User(['first_name' => 'Test', 'last_name' => 'User']);
        $html = view('auth.oauth.authorize', compact('client', 'user') + [
            'scopes' => [], 'authToken' => 'consent-token', 'request' => Request::create('/oauth/authorize'),
        ])->render();
        $this->assertStringContainsString('Existing application', $html);
        $this->assertStringContainsString('consent-token', $html);
        $this->assertStringContainsString(route('passport.authorizations.approve'), $html);
    }

    public function test_same_origin_posts_still_require_the_existing_csrf_token(): void
    {
        $middleware = new class($this->app, $this->app['encrypter']) extends VerifyCsrfToken {
            protected function runningUnitTests() { return false; }
        };
        $session = $this->app['session']->driver();
        $session->start();
        $session->regenerateToken();
        $request = Request::create('/applications', 'POST', ['_token' => $session->token()]);
        $request->setLaravelSession($session);
        $request->headers->set('Sec-Fetch-Site', 'same-origin');
        $this->assertSame(200, $middleware->handle($request, fn () => new Response('ok'))->getStatusCode());

        $request->request->remove('_token');
        $this->expectException(TokenMismatchException::class);
        $middleware->handle($request, fn () => new Response('must not reach handler'));
    }

    public function test_password_grant_issues_a_signed_bearer_token_for_a_legacy_client(): void
    {
        // Exercise OAuth2 v9 and the real guard; only database repositories are mocked.
        $client = Passport::client();
        $client->setRawAttributes(['id' => 7, 'name' => 'Legacy password client',
            'secret' => 'existing-secret', 'redirect' => '', 'user_id' => null,
            'password_client' => true, 'personal_access_client' => false, 'revoked' => false]);
        $clients = Mockery::mock(ClientRepository::class);
        $clients->shouldReceive('findActive')->with('7')->andReturn($client);
        $this->app->instance(ClientRepository::class, $clients);

        $users = Mockery::mock(\Laravel\Passport\Bridge\UserRepository::class);
        $users->shouldReceive('getUserEntityByUserCredentials')->once()
            ->with('test@example.com', 'test-password', 'password', Mockery::type(\Laravel\Passport\Bridge\Client::class))
            ->andReturn(new \Laravel\Passport\Bridge\User('123'));
        $this->app->instance(\Laravel\Passport\Bridge\UserRepository::class, $users);

        $tokens = Mockery::mock(\Laravel\Passport\Bridge\AccessTokenRepository::class, [$this->app['events']])->makePartial();
        $tokens->shouldReceive('persistNewAccessToken')->once();
        $tokens->shouldReceive('isAccessTokenRevoked')->andReturnFalse();
        $this->app->instance(\Laravel\Passport\Bridge\AccessTokenRepository::class, $tokens);
        $refresh = Mockery::mock(\Laravel\Passport\Bridge\RefreshTokenRepository::class, [$this->app['events']])->makePartial();
        $refresh->shouldReceive('persistNewRefreshToken')->once();
        $this->app->instance(\Laravel\Passport\Bridge\RefreshTokenRepository::class, $refresh);

        $request = (new \GuzzleHttp\Psr7\ServerRequest('POST', 'https://example.com/oauth/token'))
            ->withParsedBody(['grant_type' => 'password', 'client_id' => '7',
                'client_secret' => 'existing-secret', 'username' => 'test@example.com', 'password' => 'test-password']);
        $response = $this->app->make(\League\OAuth2\Server\AuthorizationServer::class)
            ->respondToAccessTokenRequest($request, new \GuzzleHttp\Psr7\Response());
        $payload = json_decode((string) $response->getBody(), true);
        $this->assertSame(200, $response->getStatusCode());
        $this->assertSame('Bearer', $payload['token_type']);
        $this->assertNotEmpty($payload['refresh_token']);

        $user = new User();
        $user->id = 123;
        $provider = Mockery::mock(\Illuminate\Contracts\Auth\UserProvider::class);
        $provider->shouldReceive('retrieveById')->once()->with('123')->andReturn($user);
        $apiRequest = Request::create('/api/user');
        $apiRequest->headers->set('Authorization', 'Bearer '.$payload['access_token']);
        $guard = new \Laravel\Passport\Guards\TokenGuard(
            $this->app->make(\League\OAuth2\Server\ResourceServer::class),
            new \Laravel\Passport\PassportUserProvider($provider, 'users'),
            $clients, $this->app['encrypter'], $apiRequest
        );
        $this->assertSame($user, $guard->user());
        $this->assertFalse($user->token()->transient());
    }

    public function test_legacy_client_grants_preserve_passport_12_eligibility(): void
    {
        $client = Passport::client();
        $client->setRawAttributes(['id' => 7, 'user_id' => 123, 'secret' => 'existing-secret',
            'redirect' => 'https://example.com/callback', 'password_client' => false, 'personal_access_client' => false]);
        $this->assertTrue($client->hasGrantType('client_credentials'));
        $this->assertTrue($client->hasGrantType('authorization_code'));
        $this->assertFalse($client->hasGrantType('password'));

        $client->password_client = true;
        $this->assertTrue($client->hasGrantType('password'));
        $this->assertFalse($client->hasGrantType('authorization_code'));
        $this->assertTrue($client->hasGrantType('refresh_token'));

        $client->grant_types = ['authorization_code'];
        $this->assertSame(['authorization_code'], $client->grant_types);
        $this->assertFalse($client->hasGrantType('client_credentials'));

        $clients = Mockery::mock(ClientRepository::class);
        $clients->shouldReceive('findActive')->with('7')->andReturn($client);
        $bridge = new PassportClientRepository($clients, $this->app['hash']);
        $this->assertFalse($bridge->getClientEntity('7')->supportsGrantType('password'));
    }
}
