<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $voucher_id
 * @property int $order_id
 */
#[Fillable(['voucher_id', 'order_id'])]
class VoucherUse extends Model
{
    public const UPDATED_AT = null;
}
