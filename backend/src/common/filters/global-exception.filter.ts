import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { MESSAGE_CODES, MessageCode } from '../constants/message-codes';

interface ExceptionResponseBody {
  code?: string;
  message?: string | string[];
  error?: string;
  [key: string]: unknown;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: MessageCode | string = 'MS15';
    let message: string = MESSAGE_CODES.MS15;
    let details: unknown;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const rawResponse = exception.getResponse();
      code = this.mapStatusToCode(statusCode);
      message = MESSAGE_CODES[code as MessageCode] ?? exception.message;

      if (typeof rawResponse === 'string') {
        message = rawResponse;
      } else if (rawResponse && typeof rawResponse === 'object') {
        const body = rawResponse as ExceptionResponseBody;
        if (typeof body.code === 'string') {
          code = body.code;
        }
        if (Array.isArray(body.message)) {
          message = MESSAGE_CODES.MS02;
          code = 'MS02';
          details = body.message;
        } else if (typeof body.message === 'string') {
          message = body.message;
        }
      }
    } else if (exception instanceof Error) {
      this.logger.error(
        `Unhandled exception on ${request.method} ${request.url}: ${exception.message}`,
        exception.stack,
      );
    } else {
      this.logger.error(
        `Unknown exception on ${request.method} ${request.url}`,
        String(exception),
      );
    }

    const payload: Record<string, unknown> = {
      success: false,
      code,
      message,
      statusCode,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    if (details !== undefined) {
      payload.details = details;
    }

    response.status(statusCode).json(payload);
  }

  private mapStatusToCode(status: number): MessageCode {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'MS02';
      case HttpStatus.UNAUTHORIZED:
        return 'MS05';
      case HttpStatus.FORBIDDEN:
        return 'MS06';
      case HttpStatus.NOT_FOUND:
        return 'MS03';
      case HttpStatus.CONFLICT:
        return 'MS09';
      case HttpStatus.SERVICE_UNAVAILABLE:
        return 'MS14';
      default:
        return 'MS15';
    }
  }
}
