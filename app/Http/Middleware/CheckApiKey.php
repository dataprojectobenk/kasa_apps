<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckApiKey
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $apiKey = $request->headers->get("X-API-KEY");
        if(!$apiKey || !hash_equals(config("app.public_api_key"), $apiKey)){
            return response()->json(['message'=>'API KEY tidak valid'],401);
        }
        return $next($request);
    }
}
