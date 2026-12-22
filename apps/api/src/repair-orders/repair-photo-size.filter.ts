import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  PayloadTooLargeException,
} from '@nestjs/common';
import type { Response } from 'express';

/** Multer informa el exceso de tamaño en inglés. */
@Catch(PayloadTooLargeException)
export class RepairPhotoSizeFilter implements ExceptionFilter {
  catch(exception: PayloadTooLargeException, host: ArgumentsHost): void {
    const statusCode = exception.getStatus();

    host.switchToHttp().getResponse<Response>().status(statusCode).json({
      statusCode,
      error: 'Payload Too Large',
      message: 'Cada foto puede pesar como máximo 5 MB.',
    });
  }
}
