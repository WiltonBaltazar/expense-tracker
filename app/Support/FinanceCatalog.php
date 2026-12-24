<?php

namespace App\Support;

/** Labels and grouping for expense categories and income sources. */
class FinanceCatalog
{
    /** Categories outside the catalogue are still counted, under this group. */
    private const FALLBACK_GROUP = 'diversas';

    /** @return array<string, string> group key => label */
    public static function groups(): array
    {
        return array_column(config('finance.expense_groups'), 'label', 'key');
    }

    public static function groupOf(string $category): string
    {
        foreach (config('finance.expense_groups') as $group) {
            if (in_array($category, array_column($group['categories'], 'value'), true)) {
                return $group['key'];
            }
        }

        return self::FALLBACK_GROUP;
    }

    public static function categoryLabel(string $category): string
    {
        foreach (config('finance.expense_groups') as $group) {
            $labels = array_column($group['categories'], 'label', 'value');

            if (isset($labels[$category])) {
                return $labels[$category];
            }
        }

        return $category;
    }

    public static function sourceLabel(string $source): string
    {
        return array_column(config('finance.income_sources'), 'label', 'value')[$source] ?? $source;
    }
}
