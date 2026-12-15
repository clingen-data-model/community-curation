<?php

namespace App\Services\Reports;

use App\Gene;
use App\User;
use App\CurationGroup;
use App\CurationActivity;
use App\Contracts\ReportGenerator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\LazyCollection;
use App\Services\Search\VolunteerSearchService;

class AssignmentReportGenerator implements ReportGenerator
{
    protected $searchService;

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

    /**
     * Built entirely in SQL; hydrating models for this was the main cost.
     */
    public function streamRows(array $filterParams = []): LazyCollection
    {
        // Default (1024) could silently truncate the concatenated name lists.
        DB::statement('SET SESSION group_concat_max_len = 65535');

        $query = $this->searchService
            ->buildQuery(array_merge($filterParams, ['for_report' => true]));
        $this->qualifyOrders($query->getQuery());

        $query
            ->leftJoin('countries as ctry', 'ctry.id', '=', 'users.country_id')
            ->leftJoin('volunteer_statuses as vs', function ($join) {
                $join->on('vs.id', '=', 'users.volunteer_status_id')->whereNull('vs.deleted_at');
            })
            // Nested so assignments to deleted activities drop out without
            // also dropping the volunteer's fallback row.
            ->leftJoin('assignments as a', function ($join) {
                $join->join('curation_activities as ca', function ($caJoin) {
                    $caJoin->on('ca.id', '=', 'a.assignable_id')->whereNull('ca.deleted_at');
                })
                    ->on('a.user_id', '=', 'users.id')
                    ->where('a.assignable_type', CurationActivity::class)
                    ->whereNull('a.deleted_at');
            })
            ->select([
                'users.id as volunteer_id',
                'users.email',
                'users.first_name',
                'users.last_name',
                'ctry.name as country',
                'users.state',
                'users.city',
                'users.hypothesis_id',
            ])
            ->selectRaw(<<<'SQL'
                COALESCE(vs.name, 'MISSING WTF?!') AS current_status,
                (SELECT COUNT(*) FROM assignments a2
                    JOIN curation_activities ca2 ON ca2.id = a2.assignable_id AND ca2.deleted_at IS NULL
                    WHERE a2.user_id = users.id AND a2.assignable_type = ? AND a2.deleted_at IS NULL
                ) AS ca_assignments,
                -- MIN(id) rather than ORDER BY id LIMIT 1: as a correlated subquery
                -- the latter made MySQL scan the primary key (~1.6s vs ~50ms).
                (SELECT r.finalized_at FROM rsp_application_1 r
                    WHERE r.id = (SELECT MIN(r2.id) FROM rsp_application_1 r2
                        WHERE r2.respondent_type = ? AND r2.respondent_id = users.id AND r2.deleted_at IS NULL)
                ) AS survey_completion_date,
                a.assignable_id AS curation_activity_id,
                ca.name AS curation_activity,
                (SELECT DATE_FORMAT(ua.trained_at, '%Y-%m-%d') FROM user_aptitudes ua
                    WHERE ua.assignment_id = a.id AND ua.deleted_at IS NULL
                    ORDER BY ua.id LIMIT 1
                ) AS training_completion_date,
                (SELECT DATE_FORMAT(att.signed_at, '%Y-%m-%d') FROM attestations att
                    WHERE att.assignment_id = a.id AND att.deleted_at IS NULL
                    ORDER BY att.id LIMIT 1
                ) AS attestation_date,
                CASE WHEN a.id IS NULL THEN NULL ELSE COALESCE(
                    (SELECT GROUP_CONCAT(cg.name ORDER BY a3.id SEPARATOR ',\n')
                        FROM assignments a3
                        JOIN curation_groups cg ON cg.id = a3.assignable_id AND cg.deleted_at IS NULL
                        WHERE a3.user_id = users.id AND a3.assignable_type = ? AND a3.deleted_at IS NULL
                            AND cg.curation_activity_id = a.assignable_id
                    ), '')
                END AS assigned_curation_group,
                COALESCE(
                    (SELECT GROUP_CONCAT(g.symbol ORDER BY a4.id SEPARATOR ',\n')
                        FROM assignments a4
                        JOIN genes g ON g.id = a4.assignable_id
                        WHERE a4.user_id = users.id AND a4.assignable_type = ? AND a4.deleted_at IS NULL
                    ), '') AS assigned_gene,
                users.already_clingen_member,
                COALESCE(
                    (SELECT GROUP_CONCAT(cg2.name ORDER BY cg2.id SEPARATOR ', ')
                        FROM curation_groups cg2
                        WHERE cg2.deleted_at IS NULL AND cg2.id IN (
                            SELECT jt.cg_id FROM JSON_TABLE(users.already_member_cgs, '$[*]' COLUMNS (cg_id INT PATH '$')) jt
                        )
                    ), '') AS already_member_cgs
                SQL,
                [CurationActivity::class, User::class, CurationGroup::class, Gene::class]
            )
            ->orderBy('users.id')
            ->orderBy('a.id');

        return $query->toBase()->cursor()->map(fn ($row) => (array) $row);
    }

    public function curationActivitySheetNames(): array
    {
        return CurationActivity::pluck('name')->all();
    }

    /**
     * Sort columns come from the volunteer index (e.g. "id", "created_at")
     * and would be ambiguous once other tables are joined.
     */
    private function qualifyOrders($query): void
    {
        $query->orders = collect($query->orders)
            ->map(function ($order) {
                if (isset($order['column']) && is_string($order['column']) && ! str_contains($order['column'], '.')) {
                    $order['column'] = 'users.'.$order['column'];
                }

                return $order;
            })
            ->all();
    }
}
