import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class CleanDataInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const body = request.body;

    if (body) {
      // Limpar campos numéricos que são 0 (exceto campos obrigatórios)
      const optionalNumericFields = ['average_duration', 'average_price', 'min_age', 'max_capacity', 'city_id'];
      const requiredNumericFields = ['district_id', 'category_id'];
      
      optionalNumericFields.forEach(field => {
        if (body[field] === 0 || body[field] === '0') {
          delete body[field]; // Remove o campo se for 0
        }
      });

      // Para campos obrigatórios, converter 0 para null se necessário
      requiredNumericFields.forEach(field => {
        if (body[field] === 0 || body[field] === '0') {
          body[field] = null; // Mantém o campo mas com valor null
        }
      });

      // Limpar campos de string vazios
      const stringFields = ['booking_url', 'main_image', 'short_description'];
      
      stringFields.forEach(field => {
        if (body[field] === '' || body[field] === null || body[field] === undefined) {
          delete body[field]; // Remove o campo se estiver vazio
        }
      });

      // Limpar arrays vazios
      if (body.amenities && Array.isArray(body.amenities) && body.amenities.length === 0) {
        delete body.amenities;
      }

      if (body.images && Array.isArray(body.images) && body.images.length === 0) {
        delete body.images;
      }

      // Limpar objetos vazios
      if (body.cancellation_policy && Object.keys(body.cancellation_policy).length === 0) {
        delete body.cancellation_policy;
      }
    }

    return next.handle();
  }
}
