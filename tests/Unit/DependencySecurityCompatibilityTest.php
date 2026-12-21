<?php

namespace Tests\Unit;

use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Firebase\JWT\SignatureInvalidException;
use Illuminate\Foundation\Testing\TestCase;
use Laravel\Passport\Passport;
use Symfony\Component\Mime\Address;
use Symfony\Polyfill\Intl\Idn\Idn;
use Tests\CreatesApplication;

class DependencySecurityCompatibilityTest extends TestCase
{
    use CreatesApplication;

    public function test_cookie_signing_key_still_verifies_hs256_and_rejects_a_tampered_signature(): void
    {
        // Use Passport's existing APP_KEY-derived key; never create or rotate keys.
        $key = Passport::tokenEncryptionKey($this->app['encrypter']);
        $token = JWT::encode(['sub' => 123, 'csrf' => 'test-csrf', 'exp' => time() + 60], $key, 'HS256');
        $claims = JWT::decode($token, new Key($key, 'HS256'));
        $this->assertSame(123, $claims->sub);
        $this->assertSame('test-csrf', $claims->csrf);

        [$header, $payload, $signature] = explode('.', $token);
        $signature[0] = $signature[0] === 'A' ? 'B' : 'A';
        $this->expectException(SignatureInvalidException::class);
        JWT::decode(implode('.', [$header, $payload, $signature]), new Key($key, 'HS256'));
    }

    public function test_email_validation_and_mail_domain_encoding_remain_compatible(): void
    {
        foreach (['volunteer@example.com', 'volunteer@bücher.example'] as $email) {
            $this->assertTrue(validator(['email' => $email], ['email' => 'email'])->passes());
        }
        $this->assertFalse(validator(['email' => 'not an email'], ['email' => 'email'])->passes());
        $this->assertSame('volunteer@example.com', (new Address('volunteer@example.com'))->getEncodedAddress());
        $this->assertSame('volunteer@xn--bcher-kva.example', (new Address('volunteer@bücher.example'))->getEncodedAddress());
    }

    public function test_idn_polyfill_rejects_ascii_only_punycode_labels(): void
    {
        // Call the polyfill explicitly so this regression also runs on hosts with ext-intl.
        $flags = Idn::IDNA_USE_STD3_RULES | Idn::IDNA_CHECK_BIDI | Idn::IDNA_CHECK_CONTEXTJ
            | Idn::IDNA_NONTRANSITIONAL_TO_ASCII;
        foreach (['poc.xn--kc1zs4-.com', 'poc.kc1zs4.xn--'] as $domain) {
            $info = [];
            $this->assertFalse(Idn::idn_to_ascii($domain, $flags, Idn::INTL_IDNA_VARIANT_UTS46, $info));
            $this->assertNotSame(0, $info['errors'] & Idn::ERROR_INVALID_ACE_LABEL);
        }
        $this->assertSame('xn--bcher-kva.example', Idn::idn_to_ascii('bücher.example', $flags));
    }
}
