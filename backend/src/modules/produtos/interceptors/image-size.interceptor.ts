import { Injectable, NestInterceptor, ExecutionContext, CallHandler, BadRequestException } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class ImageSizeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const body = request.body;

    if (body && body.images && Array.isArray(body.images)) {
      const maxSizePerImage = 5 * 1024 * 1024; // 5MB por imagem
      const maxTotalSize = 50 * 1024 * 1024; // 50MB total

      let totalSize = 0;

      for (let i = 0; i < body.images.length; i++) {
        const image = body.images[i];
        
        if (typeof image === 'string' && image.startsWith('data:image/')) {
          // Remover o prefixo data:image/...;base64,
          const base64Data = image.replace(/^data:image\/[a-z]+;base64,/, '');
          
          // Calcular tamanho aproximado em bytes
          const sizeInBytes = Math.ceil((base64Data.length * 3) / 4);
          
          if (sizeInBytes > maxSizePerImage) {
            throw new BadRequestException(
              `Imagem ${i + 1} excede o limite de 5MB. Tamanho atual: ${(sizeInBytes / 1024 / 1024).toFixed(2)}MB`
            );
          }
          
          totalSize += sizeInBytes;
        }
      }

      if (totalSize > maxTotalSize) {
        throw new BadRequestException(
          `Tamanho total das imagens excede o limite de 50MB. Tamanho atual: ${(totalSize / 1024 / 1024).toFixed(2)}MB`
        );
      }
    }

    return next.handle();
  }
}
