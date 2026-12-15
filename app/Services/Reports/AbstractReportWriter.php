<?php

namespace App\Services\Reports;

use App\Contracts\ReportWriter;
use OpenSpout\Common\Entity\Style\Style;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\AbstractWriter;
use DateTimeInterface;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

abstract class AbstractReportWriter implements ReportWriter
{
    protected $writer;

    abstract public function writeData(Collection $data): static;

    public function addMetadata(Collection $data): static
    {
        return $this;
    }

    public function setPath($path): ReportWriter
    {
        $this->getWriter()->openToFile($path);

        return $this;
    }

    public function closeWriter(): static
    {
        $this->getWriter()->close();
        return $this;
    }

    protected function buildHeader($data)
    {
        $headerStyle = new Style();
        $headerStyle->setFontBold();
        return Row::fromValues(
            collect($data->first())->keys()
                ->transform(function ($heading) {
                    return preg_replace('/_/', ' ', Str::title($heading));
                })
                ->toArray(),
            $headerStyle
        );
    }

    public function getWriter(): AbstractWriter
    {
        return $this->writer;
    }

    protected function createRow(array $data): Row
    {
        return Row::fromValues(array_map(
            fn ($item) => $item instanceof DateTimeInterface ? $item->format('Y-m-d') : $item,
            array_values($data)
        ));
    }

    public function __call($name, $arguments)
    {
        // if (!method_exists($this, $name)) {
        // Call the method on the writer.
        if (method_exists($this->getWriter(), $name)) {
            return call_user_func_array([$this->writer, $name], $arguments);
        }
        // }
    }
}
