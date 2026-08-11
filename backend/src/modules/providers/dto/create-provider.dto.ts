import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsOptional,
  IsEmail,
  IsUrl,
  IsLatitude,
  IsLongitude,
  ValidateIf,
  IsBoolean,
  Validate,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateProviderDto {
  @ApiProperty({
    description: 'ID do usuário proprietário (opcional para admins)',
    example: 1,
    required: false
  })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  owner_user_id?: number;

  @ApiProperty({
    description: 'Nome da empresa',
    example: 'Turismo Moçambique Lda',
  })
  @IsString()
  company_name: string;

  @ApiProperty({
    description: 'Descrição da empresa',
    example: 'Empresa de turismo especializada em safaris',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Telefone da empresa',
    example: '+258123456789',
    required: false,
  })
  @IsOptional()
  @IsString()
  company_phone?: string;

  @ApiProperty({
    description: 'Email da empresa',
    example: 'info@turismo.mz',
    required: false,
  })
  @IsOptional()
  @ValidateIf((o) => o.company_email !== null && o.company_email !== undefined && o.company_email !== '')
  @IsEmail({}, { message: 'Email da empresa deve ser um email válido' })
  company_email?: string;

  @ApiProperty({
    description: 'Website da empresa',
    example: 'https://turismo.mz',
    required: false,
  })
  @IsOptional()
  @ValidateIf((o) => o.website !== null && o.website !== undefined && o.website !== '')
  @IsUrl({}, { message: 'Website deve ser uma URL válida' })
  website?: string;

  @ApiProperty({
    description: 'Tipo de serviço',
    example: 'hotel',
    required: false,
  })
  @IsOptional()
  @IsString()
  service_type?: string;

  @ApiProperty({
    description: 'NUIT (Número Único de Identificação Tributária)',
    example: '123456789',
    required: false,
  })
  @IsOptional()
  @IsString()
  nuit?: string;

  @ApiProperty({
    description: 'Licença de operação',
    example: 'LIC123456',
    required: false,
  })
  @IsOptional()
  @IsString()
  operation_license?: string;

  @ApiProperty({
    description: 'Endereço físico completo',
    example: 'Rua das Flores, 123, Bairro Central, Maputo',
    required: false,
  })
  @IsOptional()
  @IsString()
  physical_address?: string;

  @ApiProperty({
    description: 'Redes sociais',
    example: { facebook: 'https://facebook.com/turismo', instagram: '@turismo_mz' },
    required: false,
  })
  @IsOptional()
  social_media?: any;

  @ApiProperty({
    description: 'Descrição detalhada dos serviços',
    example: 'Oferecemos serviços completos de turismo...',
    required: false,
  })
  @IsOptional()
  @IsString()
  service_description?: string;

  @ApiProperty({
    description: 'Cidade',
    example: 'Maputo',
    required: false,
  })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({
    description: 'Província',
    example: 'Maputo',
    required: false,
  })
  @IsOptional()
  @IsString()
  province?: string;

  @ApiProperty({
    description: 'Idiomas de atendimento',
    example: ['português', 'inglês', 'francês'],
    required: false,
  })
  @IsOptional()
  service_languages?: any;

  @ApiProperty({
    description: `Documentos anexos (licenças, certificados, etc).
    
**Formato de envio (base64):**
- Enviar como objeto com chaves descritivas (ex: "license", "certificate", "permit")
- Cada valor deve ser uma string no formato data URL: \`data:{mime};base64,{dados}\`

**MIME types permitidos:**
- application/pdf (.pdf)
- application/msword (.doc)
- application/vnd.openxmlformats-officedocument.wordprocessingml.document (.docx)

**Tamanho máximo:** 10MB por documento

**Resposta após criação/edição:**
- O sistema salva o arquivo físico na pasta \`uploads/providers/documents/\`
- Retorna o caminho do arquivo no formato: \`uploads/providers/documents/{nome_arquivo}\`

**Para editar:**
- Envie novo base64 para substituir um documento existente
- Envie o caminho existente para manter o documento atual
- Não inclua a chave para manter sem alteração`,
    example: {
      license: 'data:application/pdf;base64,JVBERi0xLjQKJeLjz9MKMyAwIG9iago8PC9...',
      certificate: 'data:application/pdf;base64,JVBERi0xLjQKJcOkw7zDtsOf...',
      permit: 'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,UEsDBBQABgAIAAAAIQA...'
    },
    required: false,
  })
  @IsOptional()
  attached_documents?: Record<string, string>;

  @ApiProperty({
    description: `Cópia da licença/alvará de funcionamento.
    
**Formato de envio (base64):**
- String no formato data URL: \`data:{mime};base64,{dados}\`

**MIME types permitidos:**
- application/pdf (.pdf)
- application/msword (.doc)  
- application/vnd.openxmlformats-officedocument.wordprocessingml.document (.docx)

**Tamanho máximo:** 10MB

**Resposta após criação/edição:**
- O sistema salva o arquivo físico na pasta \`uploads/providers/documents/\`
- Retorna o caminho do arquivo no formato: \`uploads/providers/documents/provider_{id}_license_copy_{timestamp}_{hash}.{ext}\`

**Para editar:**
- Envie novo base64 para substituir o documento
- Envie o caminho existente para manter
- Envie null ou string vazia para remover`,
    example: 'data:application/pdf;base64,JVBERi0xLjQKJeLjz9MKMyAwIG9iago8PC9...',
    required: false,
  })
  @IsOptional()
  @IsString()
  license_copy?: string;

  @ApiProperty({
    description: 'Logotipo/foto ilustrativa (data URL base64)',
    example: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD...',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Validate((value: string) => {
    if (!value) return true;
    const base64Data = value.replace(/^data:image\/[a-z]+;base64,/, '');
    const sizeInBytes = Math.ceil((base64Data.length * 3) / 4);
    const maxSizeInBytes = 5 * 1024 * 1024; // 5MB por imagem
    return sizeInBytes <= maxSizeInBytes;
  }, { message: 'Imagem muito grande. Máximo 5MB por imagem.' })
  logo_photo?: string;

  @ApiProperty({
    description: 'Confirma que as informações são verdadeiras',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  info_confirmed?: boolean;

  @ApiProperty({
    description: 'Autoriza uso dos dados para divulgação',
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  data_usage_authorized?: boolean;

  @ApiProperty({
    description: 'Logo da empresa',
    example: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Validate((value: string) => {
    if (!value) return true;
    const base64Data = value.replace(/^data:image\/[a-z]+;base64,/, '');
    const sizeInBytes = Math.ceil((base64Data.length * 3) / 4);
    const maxSizeInBytes = 5 * 1024 * 1024; // 5MB por imagem
    return sizeInBytes <= maxSizeInBytes;
  }, { message: 'Imagem muito grande. Máximo 5MB por imagem.' })
  logo?: string;

  @ApiProperty({
    description: 'Endereço da empresa',
    example: 'Av. Julius Nyerere, Maputo',
    required: false,
  })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({
    description: 'Latitude do estabelecimento',
    example: -25.9692,
    required: false,
  })
  @IsOptional()
  @ValidateIf((o) => o.latitude !== null && o.latitude !== undefined)
  @IsLatitude()
  @Type(() => Number)
  latitude?: number;

  @ApiProperty({
    description: 'Longitude do estabelecimento',
    example: 32.5732,
    required: false,
  })
  @IsOptional()
  @ValidateIf((o) => o.longitude !== null && o.longitude !== undefined)
  @IsLongitude()
  @Type(() => Number)
  longitude?: number;

  @ApiProperty({
    description: 'Número fiscal',
    example: '123456789',
    required: false,
  })
  @IsOptional()
  @IsString()
  tax_number?: string;

  @ApiProperty({
    description: 'Termos e condições',
    example: 'Termos e condições da empresa...',
    required: false,
  })
  @IsOptional()
  @IsString()
  terms_conditions?: string;
}
