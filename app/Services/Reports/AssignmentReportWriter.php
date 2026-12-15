<?php

namespace App\Services\Reports;

use App\Contracts\ReportWriter;
use OpenSpout\Writer\XLSX\Writer as XlsxWriter;
use Illuminate\Support\Collection;

class AssignmentReportWriter extends AbstractReportWriter implements ReportWriter
{
    protected $writer;

    public function __construct(XlsxWriter $writer)
    {
        $this->writer = $writer;
    }

    public function writeData(Collection $data): static
    {
        $this->writeRows($data['all'], $data->keys()->diff(['all', 'unassigned'])->values()->all());
        $this->closeWriter();

        return $this;
    }

    /**
     * Sheets are filled in one pass so rows needn't be buffered per sheet.
     */
    public function writeRows(iterable $rows, array $caSheetNames): static
    {
        $sheets = null;
        foreach ($rows as $row) {
            $sheets ??= $this->initializeSheets($row, $caSheetNames);

            $ca = $row['curation_activity'];
            $targets = ['all', is_null($ca) ? 'unassigned' : (in_array($ca, $caSheetNames, true) ? $ca : null)];
            foreach (array_filter($targets) as $name) {
                $this->writer->setCurrentSheet($sheets[$name]);
                $this->writer->addRow($this->createRow($row));
            }
        }

        return $this;
    }

    private function initializeSheets(array $firstRow, array $caSheetNames): array
    {
        $header = $this->buildHeader(collect([$firstRow]));
        $sheets = [];
        $sheet = $this->getCurrentSheet();
        foreach (['all', ...$caSheetNames, 'unassigned'] as $name) {
            if ($sheet->getName() !== 'Sheet1') {
                $sheet = $this->addNewSheetAndMakeItCurrent();
            }
            $sheet->setName($name);
            $this->addRow($header);
            $sheets[$name] = $sheet;
        }

        return $sheets;
    }
}
