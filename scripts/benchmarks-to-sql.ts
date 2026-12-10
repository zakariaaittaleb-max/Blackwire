/**
 * Imprime les lignes SQL des repères du Radar Digital. Usage : npm run benchmarks:sql
 * Recopier le résultat dans la migration supabase/migrations/*_blackwire_benchmarks.sql
 * (un test vérifie que la migration et lib/radar/benchmarks.ts restent identiques).
 */
import { benchmarksSql } from "../lib/radar/benchmarks-sql.ts";

console.log(benchmarksSql());
