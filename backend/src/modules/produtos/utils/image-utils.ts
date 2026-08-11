import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export class ImageUtils {
  /**
   * Gera um nome único para uma imagem
   * @param produtoId - ID do produto
   * @param index - Índice da imagem
   * @param imageType - Tipo da imagem (jpeg, png, etc.)
   * @param base64Data - Dados base64 da imagem para gerar hash
   * @returns Nome único do arquivo
   */
  static generateUniqueFileName(
    produtoId: number, 
    index: number, 
    imageType: string, 
    base64Data: string
  ): string {
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const hash = crypto.createHash('md5').update(base64Data).digest('hex').substring(0, 8);
    
    return `produto_${produtoId}_${timestamp}_${randomSuffix}_${hash}.${imageType}`;
  }

  /**
   * Verifica se um arquivo já existe e gera um novo nome se necessário
   * @param uploadDir - Diretório de upload
   * @param fileName - Nome do arquivo
   * @returns Nome único do arquivo
   */
  static ensureUniqueFileName(uploadDir: string, fileName: string): string {
    let fullPath = path.join(uploadDir, fileName);
    let counter = 0;
    
    while (fs.existsSync(fullPath)) {
      counter++;
      const nameWithoutExt = fileName.substring(0, fileName.lastIndexOf('.'));
      const extension = fileName.substring(fileName.lastIndexOf('.'));
      const newFileName = `${nameWithoutExt}_${counter}${extension}`;
      fullPath = path.join(uploadDir, newFileName);
    }
    
    return path.basename(fullPath);
  }

  /**
   * Valida e processa dados base64 de imagem
   * @param base64Data - Dados base64 da imagem
   * @returns Objeto com dados processados
   */
  static processBase64Image(base64Data: string): {
    base64Image: string;
    imageType: string;
    mimeType: string;
  } {
    if (!base64Data || typeof base64Data !== 'string') {
      throw new Error('Dados base64 inválidos');
    }

    // Remover prefixo e validar formato
    const matches = base64Data.match(/^data:image\/([a-zA-Z]*);base64,(.*)$/);
    let base64Image: string;
    let imageType: string = 'jpeg';
    let mimeType: string = 'image/jpeg';

    if (matches) {
      imageType = matches[1] || 'jpeg';
      base64Image = matches[2];
      mimeType = `image/${imageType}`;
    } else {
      // Assumir que já vem sem prefixo
      base64Image = base64Data;
    }

    const supportedTypes = ['jpeg', 'jpg', 'png', 'avif', 'webp'];
    if (mimeType && !supportedTypes.some((t) => mimeType.toLowerCase().includes(t))) {
      throw new Error(`Tipo de imagem não suportado: ${mimeType}. Tipos suportados: ${supportedTypes.join(', ')}`);
    }

    // Validar se o base64 não está vazio
    if (!base64Image) {
      throw new Error('Dados base64 vazios após processamento');
    }

    return { base64Image, imageType, mimeType };
  }

  /**
   * Cria o diretório de upload se não existir
   * @param uploadDir - Caminho do diretório
   * @returns Caminho absoluto do diretório
   */
  static ensureUploadDirectory(uploadDir: string): string {
    const absolutePath = path.resolve(uploadDir);
    
    if (!fs.existsSync(absolutePath)) {
      fs.mkdirSync(absolutePath, { recursive: true });
    }

    // Verificar permissões de escrita
    try {
      fs.accessSync(absolutePath, fs.constants.W_OK);
    } catch (error) {
      throw new Error(`Sem permissões de escrita no diretório: ${absolutePath}`);
    }

    return absolutePath;
  }

  /**
   * Salva o logo do provider em uploads/logos
   * @param base64Data - Dados base64 da imagem
   * @param providerId - ID do provider
   * @returns Caminho relativo do arquivo salvo
   */
  static async saveBase64Logo(
    base64Data: string,
    providerId: number
  ): Promise<string> {
    try {
      const { base64Image, imageType } = this.processBase64Image(base64Data);
      const imageBuffer = Buffer.from(base64Image, 'base64');
      if (imageBuffer.length === 0) {
        throw new Error('Buffer da imagem está vazio');
      }

      const maxSize = 5 * 1024 * 1024;
      if (imageBuffer.length > maxSize) {
        throw new Error('Imagem muito grande. Máximo 5MB');
      }

      const timestamp = Date.now();
      const randomSuffix = Math.random().toString(36).substring(2, 8);
      const hash = crypto.createHash('md5').update(base64Image).digest('hex').substring(0, 8);
      
      // Prefixo logo
      let fileName = `logo_${providerId}_${timestamp}_${randomSuffix}_${hash}.${imageType}`;

      // Diretório uploads/logos
      const uploadDir = this.ensureUploadDirectory(path.resolve(process.cwd(), 'uploads', 'logos'));
      
      fileName = this.ensureUniqueFileName(uploadDir, fileName);
      const fullPath = path.join(uploadDir, fileName);

      await fs.promises.writeFile(fullPath, imageBuffer);

      if (!fs.existsSync(fullPath)) {
        throw new Error(`Arquivo não foi criado: ${fullPath}`);
      }

      const stats = fs.statSync(fullPath);
      if (stats.size === 0) {
        throw new Error('Arquivo criado mas está vazio');
      }

      // Retorna caminho relativo
      return `uploads/logos/${fileName}`;

    } catch (error) {
       console.error('Erro ao salvar logo:', {
        error: (error)?.message,
        providerId,
      });
      throw error;
    }
  }

  /**
   * Salva uma imagem base64 como arquivo
   * @param base64Data - Dados base64 da imagem
   * @param produtoId - ID do produto
   * @param index - Índice da imagem
   * @returns Caminho relativo do arquivo salvo
   */
  static async saveBase64Image(
    base64Data: string, 
    produtoId: number, 
    index: number
  ): Promise<string> {
    try {
      // Processar dados base64
      const { base64Image, imageType, mimeType } = this.processBase64Image(base64Data);

      const imageBuffer = Buffer.from(base64Image, 'base64');
      if (imageBuffer.length === 0) {
        throw new Error('Buffer da imagem está vazio');
      }

      const maxSize = 5 * 1024 * 1024;
      if (imageBuffer.length > maxSize) {
        throw new Error('Imagem muito grande. Máximo 5MB');
      }

      // Gerar nome único do arquivo
      let fileName = this.generateUniqueFileName(produtoId, index, imageType, base64Image);

      // Definir diretório de upload
      const uploadDir = this.ensureUploadDirectory(path.join(__dirname, '..', '..', '..', 'uploads'));

      // Garantir nome único
      fileName = this.ensureUniqueFileName(uploadDir, fileName);

      // Caminho completo do arquivo
      const fullPath = path.join(uploadDir, fileName);

      // Salvar o arquivo
      await fs.promises.writeFile(fullPath, imageBuffer);

      // Verificar se o arquivo foi realmente criado
      if (!fs.existsSync(fullPath)) {
        throw new Error(`Arquivo não foi criado: ${fullPath}`);
      }

      // Verificar tamanho do arquivo
      const stats = fs.statSync(fullPath);

      if (stats.size === 0) {
        throw new Error('Arquivo criado mas está vazio');
      }

      // Retornar caminho relativo
      return `uploads/${fileName}`;

    } catch (error) {
      console.error('Erro detalhado ao salvar imagem:', {
        error: error.message,
        produtoId,
        index,
        base64Length: base64Data ? base64Data.length : 0,
        stack: error.stack
      });
      throw error;
    }
  }

  /**
   * Salva uma imagem base64 como arquivo com prefixo customizado
   * @param base64Data - Dados base64 da imagem
   * @param entityId - ID da entidade (província, provider, etc.)
   * @param index - Índice ou timestamp
   * @param prefix - Prefixo do arquivo (ex.: 'province')
   * @returns Caminho relativo com barra inicial para servir via estático
   */
  static async saveBase64ImageWithPrefix(
    base64Data: string,
    entityId: number,
    index: number,
    prefix: string = 'produto',
  ): Promise<string> {
    try {
      const { base64Image, imageType } = this.processBase64Image(base64Data);
      const imageBuffer = Buffer.from(base64Image, 'base64');
      if (imageBuffer.length === 0) {
        throw new Error('Buffer da imagem está vazio');
      }

      const maxSize = 5 * 1024 * 1024;
      if (imageBuffer.length > maxSize) {
        throw new Error('Imagem muito grande. Máximo 5MB');
      }
      // Nome único com prefixo customizado
      const timestamp = Date.now();
      const randomSuffix = Math.random().toString(36).substring(2, 8);
      const hash = crypto.createHash('md5').update(base64Image).digest('hex').substring(0, 8);
      let fileName = `${prefix}_${entityId}_${timestamp}_${randomSuffix}_${hash}.${imageType}`;

      // Diretório de upload baseado no diretório do processo para alinhar com ServeStatic
      const uploadDir = this.ensureUploadDirectory(require('path').resolve(process.cwd(), 'uploads'));

      fileName = this.ensureUniqueFileName(uploadDir, fileName);
      const fullPath = require('path').join(uploadDir, fileName);

      await fs.promises.writeFile(fullPath, imageBuffer);

      if (!fs.existsSync(fullPath)) {
        throw new Error(`Arquivo não foi criado: ${fullPath}`);
      }

      const stats = fs.statSync(fullPath);
      if (stats.size === 0) {
        throw new Error('Arquivo criado mas está vazio');
      }

      // Retorna caminho com barra inicial, consistente com ServeStatic (/uploads)
      return `/uploads/${fileName}`;
    } catch (error) {
      console.error('Erro ao salvar imagem com prefixo:', {
        error: (error)?.message,
        entityId,
        index,
        prefix,
        base64Length: base64Data ? base64Data.length : 0,
      });
      throw error;
    }
  }
}
