<?php

use App\Http\Controllers\ActivityController;
use App\Http\Controllers\JournalController;
use Illuminate\Support\Facades\Route;

Route::post('v1/activity', [ActivityController::class, 'upload'])->middleware('throttle:60,1');

Route::get('v1/widget/summary', [JournalController::class, 'widgetSummary'])->middleware('throttle:60,1');
