<?php

namespace Tests\Unit;

use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\Facades\Auth;
use Illuminate\View\Compilers\BladeCompiler;
use PHPUnit\Framework\TestCase;

class SignedAttestationBladeCardTest extends TestCase
{
    private function renderContent(bool $signed, int $viewerId): string
    {
        $source = file_get_contents(__DIR__.'/../../resources/views/attestations/attestation.blade.php');
        $this->assertStringContainsString('@if ($attestation->signed_at)', $source);
        $this->assertStringContainsString('@if(Auth::user()->id == $attestation->user_id)', $source);
        preg_match("/@section\('content'\)([\s\S]*?)@endsection/", $source, $matches);
        $attestation = (object) ['signed_at' => $signed ? '2026-10-17' : null, 'user_id' => 7];
        $previous = Auth::getFacadeRoot();
        Auth::swap(new class($viewerId) {
            public function __construct(private int $id) {}
            public function user(): object { return (object) ['id' => $this->id]; }
        });
        // Isolate the unsigned include; never render a real signing form or query a database.
        $resolver = new class {
            public function resolve($attestation): string { return 'unsigned-fixture'; }
        };
        $__env = new class {
            public function make($view, $data, $mergeData): object
            {
                TestCase::assertSame('unsigned-fixture', $view);
                TestCase::assertSame(7, $data['attestation']->user_id);
                return new class {
                    public function render(): string { return '<span data-test="unsigned">Unsigned fixture</span>'; }
                };
            }
        };
        $compiler = new BladeCompiler(new Filesystem(), sys_get_temp_dir());
        ob_start();
        try {
            // Supply the application's Auth alias without booting its services.
            eval('use Illuminate\\Support\\Facades\\Auth; ?>'.$compiler->compileString($matches[1]));
            return ob_get_contents();
        } finally {
            ob_end_clean();
            Auth::swap($previous);
        }
    }

    private function assertSignedShell(string $html, string $href, string $label): void
    {
        $dom = new \DOMDocument();
        $dom->loadHTML($html);
        $xpath = new \DOMXPath($dom);
        $this->assertSame(1, $xpath->query('//div[@class="card lead"]/div[@class="card-body"]')->length);
        $this->assertSame('This attestation has already been completed.', $xpath->query('//p')->item(0)->textContent);
        $this->assertSame(1, $xpath->query('//a')->length);
        $this->assertSame($href, $xpath->query('//a')->item(0)->getAttribute('href'));
        $this->assertSame($label, $xpath->query('//a')->item(0)->textContent);
        $this->assertStringNotContainsString('b-card', $html);
        $this->assertStringNotContainsString('Unsigned fixture', $html);
    }

    public function test_signed_owner_gets_only_home_navigation(): void
    {
        $this->assertSignedShell($this->renderContent(true, 7), '/', 'Go back home');
    }

    public function test_signed_other_viewer_gets_only_volunteer_navigation(): void
    {
        $this->assertSignedShell($this->renderContent(true, 8), '/volunteers/7', 'Back to volunteer');
    }

    public function test_unsigned_state_retains_include_and_has_no_signed_card(): void
    {
        $html = $this->renderContent(false, 7);
        $this->assertStringContainsString('Unsigned fixture', $html);
        $this->assertStringNotContainsString('card', $html);
        $this->assertStringNotContainsString('This attestation has already been completed.', $html);
        $this->assertStringNotContainsString('<a ', $html);
    }
}
