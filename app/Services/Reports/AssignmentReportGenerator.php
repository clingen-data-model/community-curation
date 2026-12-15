<?php

namespace App\Services\Reports;

use App\Gene;
use App\CurationGroup;
use App\CurationActivity;
use App\Contracts\ReportGenerator;
use Illuminate\Support\Collection;
use Illuminate\Support\LazyCollection;
use App\Services\Search\VolunteerSearchService;

class AssignmentReportGenerator implements ReportGenerator
{
    protected $searchService;
    private Collection $curationGroupNames;

    public function __construct(VolunteerSearchService $searchService)
    {
        $this->searchService = $searchService;
    }

    public function generate($filterParams = []): Collection
    {
        $allRows = $this->streamRows($filterParams)->collect();

        $data = collect(['all' => $allRows]);
        foreach ($this->curationActivitySheetNames() as $name) {
            $data[$name] = $allRows->where('curation_activity', $name);
        }
        $data['unassigned'] = $allRows->whereNull('curation_activity');

        return $data;
    }

    public function streamRows(array $filterParams = [], int $chunkSize = 500): LazyCollection
    {
        $this->curationGroupNames = CurationGroup::orderBy('id')->pluck('name', 'id');

        return $this->searchService
            ->buildQuery($this->queryParams($filterParams))
            // Tie-breaker so offset paging is stable when sorted by a non-unique column.
            ->orderBy('users.id')
            ->lazy($chunkSize)
            ->flatMap(fn ($volunteer) => $this->convertToRow($volunteer));
    }

    public function curationActivitySheetNames(): array
    {
        return CurationActivity::pluck('name')->all();
    }

    private function convertToRow($volunteer)
    {
        $base = [
            'volunteer_id' => $volunteer->id,
            'email' => $volunteer->email,
            'first_name' => $volunteer->first_name,
            'last_name' => $volunteer->last_name,
            'country' => ($volunteer->country) ? $volunteer->country->name : null,
            'state' => $volunteer->state,
            'city' => $volunteer->city,
            'hypothesis_id' => $volunteer->hypothesis_id,
            'current_status' => $volunteer->volunteerStatus ? $volunteer->volunteerStatus->name : 'MISSING WTF?!',
            'ca_assignments' => $volunteer->assignments->isCurationActivity()->count(),
            'survey_completion_date' => ($volunteer->application) ? $volunteer->application->finalized_at : null,
        ];

        // Not tied to a curation activity, so these go on every row, including the unassigned one.
        $volunteerFields = [
            'assigned_gene'          => $volunteer->assignments
                                        ->isType(Gene::class)
                                        ->pluck('assignable.name')
                                        ->join(",\n"),
            'already_clingen_member' => $volunteer->already_clingen_member,
            // Avoids User::memberGroups, which queries once per call.
            'already_member_cgs'     => $this->curationGroupNames
                                        ->only((array) $volunteer->already_member_cgs)
                                        ->join(', '),
        ];

        $caAssignments = $volunteer->assignments->isCurationActivity();

        if ($caAssignments->isEmpty()) {
            return collect([array_merge(
                $base,
                [
                    'curation_activity_id' => null,
                    'curation_activity' => null,
                    'training_completion_date' => null,
                    'attestation_date' => null,
                    'assigned_curation_group' => null,
                ],
                $volunteerFields
            )]);
        }

        return $caAssignments
            ->transform(function ($assignment) use ($base, $volunteer, $volunteerFields) {
                return array_merge(
                    $base,
                    [
                            'curation_activity_id'      => $assignment->assignable->id,
                            'curation_activity'         => $assignment->assignable->name,
                            'training_completion_date'  => ($assignment->userAptitudes->first())
                                                            ? $assignment->userAptitudes->first()->trained_at
                                                            : null,
                            'attestation_date'          => ($assignment->attestations->first())
                                                            ? $assignment->attestations->first()->signed_at
                                                            : null,
                            'assigned_curation_group'   => $volunteer->assignments
                                                            ->filter(function ($item) use ($assignment) {
                                                                return $item->assignable_type == CurationGroup::class
                                                                    && $item->assignable->curation_activity_id == $assignment->assignable_id;
                                                            })
                                                            ->pluck('assignable.name')
                                                            ->join(",\n"),
                    ],
                    $volunteerFields
                );
            });
    }


    private function queryParams(array $filterParams): array
    {
        return array_merge([
            'with' => [
                'country',
                'volunteerStatus',
                'assignments',
                'assignments.userAptitudes',
                'assignments.assignable',
                'assignments.attestations',
                'application',
            ],
            ], $filterParams, ['for_report' => true]);
    }
}
