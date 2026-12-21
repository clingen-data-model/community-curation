<?php

namespace Tests\Unit;

use App\CurationActivity;
use App\Services\Reports\ApplicationReportWriter;
use App\SurveyResponse;
use App\TrainingSession;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Carbon as IlluminateCarbon;
use Mockery;
use Tests\CreatesApplication;

// Laravel 12 requires Carbon 3; exercise the application's date boundaries.
class Laravel12CompatibilityTest extends TestCase
{
    use CreatesApplication;

    public function test_sirs_finalization_accepts_carbon_and_preserves_serialized_dates(): void
    {
        // Persistence/workflow tests belong to the existing MySQL-backed suite.
        $response = Mockery::mock(SurveyResponse::class)->makePartial();
        $response->setTable('rsp_application_1');
        $response->shouldReceive('save')->once()->andReturnTrue();
        $date = Carbon::parse('2026-10-07 12:30:00', 'UTC');

        $response->finalize($date);

        $this->assertSame('2026-10-07 12:30:00', $response->getAttributes()['finalized_at']);
        $this->assertTrue($response->finalized_at->equalTo($date));
        $this->assertSame('2026-10-07T12:30:00.000000Z', $response->attributesToArray()['finalized_at']);
    }

    public function test_training_dates_keep_comparison_and_calendar_output(): void
    {
        $this->travelTo(Carbon::parse('2026-10-07 12:00:00', 'UTC'));
        $session = new TrainingSession([
            'starts_at' => '2026-10-08 13:00:00',
            'ends_at' => '2026-10-08 14:00:00',
            'url' => 'https://example.com/training',
        ]);
        $session->setRelation('topic', new CurationActivity(['name' => 'Test activity']));

        $this->assertTrue($session->isUpcoming());
        $this->assertFalse($session->isPast());
        $this->assertSame('2026-10-08T13:00:00.000000Z', $session->attributesToArray()['starts_at']);
        $this->assertStringContainsString('DTSTART;TZID=UTC:20261008T130000', $session->getIcsString());
        $this->assertStringContainsString('DTEND;TZID=UTC:20261008T140000', $session->getIcsString());

        $this->travelTo(Carbon::parse('2026-10-09 12:00:00', 'UTC'));
        $this->assertFalse($session->isUpcoming());
        $this->assertTrue($session->isPast());
    }

    public function test_report_dates_remain_date_only_strings(): void
    {
        $writer = $this->app->make(ApplicationReportWriter::class);
        $createRow = new \ReflectionMethod($writer, 'createRow');
        $row = $createRow->invoke($writer, [
            Carbon::parse('2026-10-07 23:30:00', 'UTC'),
            IlluminateCarbon::parse('2026-10-08 00:30:00', 'UTC'),
        ]);

        $this->assertSame(['2026-10-07', '2026-10-08'], $row->toArray());
    }
}
