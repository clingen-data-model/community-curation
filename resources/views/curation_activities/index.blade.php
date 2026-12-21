@extends('layouts.app')

@section('content')
    <div class="card">
        <div class="card-body">
            <h4 class="card-title">Curation Activities</h4>
            <curation-activity-list :initial-activities="{{$curationActivities}}"></curation-activity-list>
        </div>
    </div>
@endsection