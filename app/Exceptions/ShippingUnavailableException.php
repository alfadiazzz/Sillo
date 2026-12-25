<?php

namespace App\Exceptions;

use RuntimeException;

/** Layanan pengiriman tidak menjawab, menolak, atau belum diatur. */
class ShippingUnavailableException extends RuntimeException {}
