<?php

namespace App\Enums;

enum TagType: string
{
    case Scent = 'aroma';
    case Mood = 'suasana';
    case Occasion = 'kegunaan';
}
