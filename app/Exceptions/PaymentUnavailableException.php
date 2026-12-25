<?php

namespace App\Exceptions;

use RuntimeException;

/** Layanan pembayaran tidak menjawab, menolak, atau belum diatur. */
class PaymentUnavailableException extends RuntimeException {}
