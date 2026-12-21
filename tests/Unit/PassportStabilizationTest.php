<?php

namespace Tests\Unit;

use App\User;
use Defuse\Crypto\Crypto;
use GuzzleHttp\Psr7\ServerRequest;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Http\Request;
use Laravel\Passport\ClientRepository;
use Laravel\Passport\Passport;
use League\OAuth2\Server\AuthorizationServer;
use League\OAuth2\Server\Exception\OAuthServerException;
use League\OAuth2\Server\ResourceServer;
use Mockery;
use Tests\CreatesApplication;

/** Real signing, encryption and grant validation, with in-memory persistence only. */
class PassportStabilizationTest extends TestCase
{
    use CreatesApplication;

    private ClientRepository $clients;
    private array $revoked = [];

    private function configureClient(string $userId = '123', bool $hashed = false): void
    {
        $client = Passport::client();
        $client->setRawAttributes(['id' => 7, 'name' => 'Legacy client',
            'secret' => 'existing-secret', 'redirect' => '', 'user_id' => null,
            'password_client' => true, 'personal_access_client' => false, 'revoked' => false]);
        if ($hashed) {
            $client->secret = 'existing-secret';
        }
        $this->clients = Mockery::mock(ClientRepository::class);
        $this->clients->shouldReceive('findActive')->with('7')->andReturn($client);
        $this->app->instance(ClientRepository::class, $this->clients);
        $users = Mockery::mock(\Laravel\Passport\Bridge\UserRepository::class);
        $users->shouldReceive('getUserEntityByUserCredentials')
            ->with('test@example.com', 'test-password', 'password', Mockery::type(\Laravel\Passport\Bridge\Client::class))
            ->andReturn(new \Laravel\Passport\Bridge\User($userId));
        $this->app->instance(\Laravel\Passport\Bridge\UserRepository::class, $users);

        foreach ([\Laravel\Passport\Bridge\AccessTokenRepository::class => 'AccessToken',
            \Laravel\Passport\Bridge\RefreshTokenRepository::class => 'RefreshToken'] as $class => $kind) {
            $repository = Mockery::mock($class, [$this->app['events']])->makePartial();
            $repository->shouldReceive('persistNew'.$kind)->andReturnUsing(function ($token) {
                $this->revoked[$token->getIdentifier()] = false;
            });
            $repository->shouldReceive('is'.$kind.'Revoked')->andReturnUsing(fn ($id) => $this->revoked[$id] ?? true);
            $repository->shouldReceive('revoke'.$kind)->andReturnUsing(function ($id) {
                $this->revoked[$id] = true;
            });
            $this->app->instance($class, $repository);
        }
    }

    private function issue(array $parameters = []): array
    {
        $request = (new ServerRequest('POST', 'https://example.com/oauth/token'))->withParsedBody(
            $parameters + ['grant_type' => 'password', 'client_id' => '7', 'client_secret' => 'existing-secret',
                'username' => 'test@example.com', 'password' => 'test-password']
        );
        $response = $this->app->make(AuthorizationServer::class)
            ->respondToAccessTokenRequest($request, new \GuzzleHttp\Psr7\Response());
        $this->assertSame(200, $response->getStatusCode());
        return json_decode((string) $response->getBody(), true, 512, JSON_THROW_ON_ERROR);
    }

    private function authenticatedRequest(string $token): \Psr\Http\Message\ServerRequestInterface
    {
        return $this->app->make(ResourceServer::class)->validateAuthenticatedRequest(
            (new ServerRequest('GET', 'https://example.com/api/user'))->withHeader('Authorization', 'Bearer '.$token)
        );
    }

    private function guardUser(string $token, ?string $expectedUserId): ?User
    {
        $provider = Mockery::mock(\Illuminate\Contracts\Auth\UserProvider::class);
        if ($expectedUserId === null) {
            $provider->shouldNotReceive('retrieveById');
        } else {
            $user = new User();
            $user->id = (int) $expectedUserId;
            $provider->shouldReceive('retrieveById')->once()->with($expectedUserId)->andReturn($user);
        }
        $request = Request::create('/api/user');
        $request->headers->set('Authorization', 'Bearer '.$token);
        return (new \Laravel\Passport\Guards\TokenGuard($this->app->make(ResourceServer::class),
            new \Laravel\Passport\PassportUserProvider($provider, 'users'), $this->clients,
            $this->app['encrypter'], $request))->user();
    }

    public function test_password_and_refreshed_tokens_with_colliding_ids_are_rejected_by_the_user_guard(): void
    {
        $this->configureClient('7');
        $tokens = $this->issue();
        for ($rotation = 0; $rotation < 2; $rotation++) {
            $request = $this->authenticatedRequest($tokens['access_token']);
            $this->assertSame('7', $request->getAttribute('oauth_user_id'));
            $this->assertSame('7', $request->getAttribute('oauth_client_id'));
            $this->assertNull($this->guardUser($tokens['access_token'], null));
            if ($rotation === 0) {
                $tokens = $this->issue(['grant_type' => 'refresh_token', 'refresh_token' => $tokens['refresh_token']]);
            }
        }
    }

    public function test_hashed_client_refresh_accepts_legacy_integer_user_id_and_revokes_old_tokens(): void
    {
        $this->configureClient('123', true);
        $original = $this->issue();
        $this->assertSame(123, $this->guardUser($original['access_token'], '123')->id);
        $key = Passport::tokenEncryptionKey($this->app['encrypter']);
        $legacy = json_decode(Crypto::decryptWithPassword($original['refresh_token'], $key), true);
        $legacy['user_id'] = 123;
        $refreshToken = Crypto::encryptWithPassword(json_encode($legacy), $key);
        $renewed = $this->issue(['grant_type' => 'refresh_token', 'refresh_token' => $refreshToken]);
        $this->assertSame(123, $this->guardUser($renewed['access_token'], '123')->id);
        $this->assertTrue($this->revoked[$legacy['access_token_id']]);
        $this->assertTrue($this->revoked[$legacy['refresh_token_id']]);
        $this->expectException(OAuthServerException::class);
        $this->issue(['grant_type' => 'refresh_token', 'refresh_token' => $refreshToken]);
    }

    public function test_client_credentials_validate_without_impersonating_a_user(): void
    {
        $this->configureClient('7');
        $token = $this->issue(['grant_type' => 'client_credentials'])['access_token'];
        $this->assertSame('7', $this->authenticatedRequest($token)->getAttribute('oauth_client_id'));
        $this->assertNull($this->guardUser($token, null));
        $request = Request::create('/machine-endpoint');
        $request->headers->set('Authorization', 'Bearer '.$token);
        $middleware = new \Laravel\Passport\Http\Middleware\CheckToken($this->app->make(ResourceServer::class));
        $this->assertSame(200, $middleware->handle($request, fn () => new \Illuminate\Http\Response('ok'))->getStatusCode());
        $this->expectException(\Laravel\Passport\Exceptions\MissingScopeException::class);
        $middleware->handle($request, fn () => new \Illuminate\Http\Response('unreachable'), 'required-scope');
    }

    public function test_wrong_client_secret_is_rejected_by_the_authorization_server(): void
    {
        $this->configureClient();
        $this->expectException(OAuthServerException::class);
        $this->expectExceptionMessage('Client authentication failed');
        $this->issue(['client_secret' => 'wrong-secret']);
    }

    public function test_tampered_bearer_token_is_rejected(): void
    {
        $this->configureClient();
        $token = $this->issue()['access_token'];
        [$header, $payload, $signature] = explode('.', $token);
        $signature[0] = $signature[0] === 'A' ? 'B' : 'A';
        $this->expectException(OAuthServerException::class);
        $this->authenticatedRequest(implode('.', [$header, $payload, $signature]));
    }

    public function test_registered_consent_response_escapes_client_and_preserves_approval_and_denial_forms(): void
    {
        $client = Passport::client();
        $client->setRawAttributes(['id' => 7, 'name' => '<script>client</script>']);
        $request = Request::create('/oauth/authorize?state=test-state');
        $response = $this->app->make(\Laravel\Passport\Contracts\AuthorizationViewResponse::class)
            ->withParameters(['client' => $client, 'user' => new User(), 'scopes' => [],
                'authToken' => 'consent-token', 'request' => $request])->toResponse($request);
        $html = $response->getContent();
        $this->assertStringContainsString('&lt;script&gt;client&lt;/script&gt;', $html);
        $this->assertStringNotContainsString('<script>client</script>', $html);
        foreach (['consent-token', 'test-state', 'name="_token"', 'value="DELETE"',
            route('passport.authorizations.approve'), route('passport.authorizations.deny')] as $value) {
            $this->assertStringContainsString($value, $html);
        }
    }

    public function test_test_configuration_isolates_database_selection_and_outgoing_mail(): void
    {
        $this->assertSame('testing', config('database.default'));
        $this->assertEmpty(config('database.connections.testing.url'));
        $this->assertSame('array', config('mail.default'));
    }
}
