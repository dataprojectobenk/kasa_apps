<?php

use Illuminate\Support\Facades\Route;

// 1. Root route
Route::get('/', function () {
    return view('app');
});

Route::get('/{any?}', function () {
    return view('app');
})->where('any', '^(?!.*api).*$');