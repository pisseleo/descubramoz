import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class CleanProviderDataInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CleanProviderDataInterceptor.name);
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const body = request.body;

    if (body) {
      // Converter campos de string vazios para null em vez de removê-los
      const stringFields = ['website', 'logo', 'description', 'company_phone', 'company_email', 'address', 'tax_number', 'terms_conditions'];
      
      stringFields.forEach(field => {
        if (body[field] === '') {
          body[field] = null; // Converte para null em vez de remover
        }
      });

      this.logger.debug(
        `CleanProviderDataInterceptor - Body after cleaning: ${JSON.stringify(
          body,
          null,
          2,
        )}`,
      );
    }

    return next.handle();
  }
}
