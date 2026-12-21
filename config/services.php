<?php

return [
    'todoist' => ['base_url' => 'https://api.todoist.com/api/v1', 'token' => env('TODOIST_TOKEN')],
    'tmon' => ['base_url' => 'https://tmon.app/api/v1', 'token' => env('TMON_TOKEN')],
    'mistral' => ['token' => env('MISTRAL_API_KEY')],
];
