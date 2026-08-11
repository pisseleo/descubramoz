import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export interface ProcessedDocument {
  base64Data: string;
  mimeType: string;
  extension: string;
}

export interface SavedDocument {
  key: string;
  filePath: string;
  originalName?: string;
}

export class DocumentUtils {
  // MIME types permitidos
  static readonly ALLOWED_MIME_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  // Mapeamento de MIME para extensão
  static readonly MIME_TO_EXTENSION: Record<string, string> = {
    'application/pdf': 'pdf',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  };

  // Tamanho máximo por documento (10MB)
  static readonly MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;

  /**
   * Diretório base para documentos de providers
   */
  static getUploadDirectory(): string {
    return path.resolve(process.cwd(), 'uploads', 'providers', 'documents');
  }

  /**
   * Garante que o diretório de upload existe
   */
  static ensureUploadDirectory(): string {
    const uploadDir = this.getUploadDirectory();
    
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    return uploadDir;
  }

  /**
   * Verifica se uma string é base64 válido
   */
  static isBase64Document(value: string): boolean {
    if (!value || typeof value !== 'string') return false;
    return value.includes(';base64,') || /^[A-Za-z0-9+/]+={0,2}$/.test(value.trim());
  }

  /**
   * Processa e valida um documento base64
   */
  static processBase64Document(base64Data: string): ProcessedDocument {
    if (!base64Data || typeof base64Data !== 'string') {
      throw new Error('Dados base64 inválidos');
    }

    // Tenta extrair MIME type e dados do formato data URL
    const match = base64Data.match(/^data:([a-zA-Z0-9\/+.\-]+);base64,(.*)$/);
    
    if (!match) {
      throw new Error('Formato de documento inválido. Use: data:{mime};base64,{dados}');
    }

    const mimeType = match[1];
    const base64Payload = match[2];

    // Validar MIME type
    if (!this.ALLOWED_MIME_TYPES.includes(mimeType)) {
      throw new Error(
        `Tipo de documento não suportado: ${mimeType}. Permitidos: pdf, doc, docx`
      );
    }

    // Validar base64
    let buffer: Buffer;
    try {
      buffer = Buffer.from(base64Payload, 'base64');
    } catch {
      throw new Error('Dados base64 inválidos');
    }

    // Validar tamanho
    if (buffer.length > this.MAX_DOCUMENT_SIZE) {
      throw new Error(`Documento muito grande. Máximo: ${this.MAX_DOCUMENT_SIZE / (1024 * 1024)}MB`);
    }

    return {
      base64Data: base64Payload,
      mimeType,
      extension: this.MIME_TO_EXTENSION[mimeType] || 'pdf',
    };
  }

  /**
   * Gera nome único para um documento
   */
  static generateUniqueFileName(
    providerId: number,
    documentKey: string,
    extension: string,
    base64Data: string
  ): string {
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const hash = crypto.createHash('md5').update(base64Data).digest('hex').substring(0, 8);
    
    // Sanitizar documentKey para evitar caracteres inválidos no nome do arquivo
    const sanitizedKey = documentKey.replace(/[^a-zA-Z0-9_-]/g, '_');
    
    return `provider_${providerId}_${sanitizedKey}_${timestamp}_${randomSuffix}_${hash}.${extension}`;
  }

  /**
   * Salva um documento base64 como arquivo físico
   */
  static async saveBase64Document(
    base64Data: string,
    providerId: number,
    documentKey: string
  ): Promise<string> {
    try {
      // Processar e validar documento
      const { base64Data: payload, extension } = this.processBase64Document(base64Data);

      // Converter para buffer
      const buffer = Buffer.from(payload, 'base64');

      // Garantir diretório existe
      const uploadDir = this.ensureUploadDirectory();

      // Gerar nome único
      const fileName = this.generateUniqueFileName(providerId, documentKey, extension, payload);

      // Caminho completo
      const fullPath = path.join(uploadDir, fileName);

      // Salvar arquivo
      await fs.promises.writeFile(fullPath, buffer);

      // Verificar se foi salvo corretamente
      if (!fs.existsSync(fullPath)) {
        throw new Error(`Falha ao salvar documento: ${fullPath}`);
      }

      const stats = fs.statSync(fullPath);
      if (stats.size === 0) {
        throw new Error('Documento salvo mas está vazio');
      }

      // Retornar caminho relativo
      return `uploads/providers/documents/${fileName}`;

    } catch (error) {
      console.error('Erro ao salvar documento:', {
        error: error.message,
        providerId,
        documentKey,
      });
      throw error;
    }
  }

  /**
   * Remove um arquivo de documento
   */
  static async deleteDocument(filePath: string): Promise<boolean> {
    try {
      if (!filePath) return false;

      // Resolver caminho absoluto
      const absolutePath = filePath.startsWith('uploads')
        ? path.resolve(process.cwd(), filePath)
        : filePath;

      if (fs.existsSync(absolutePath)) {
        await fs.promises.unlink(absolutePath);
        return true;
      }

      return false;
    } catch (error) {
      console.error(`Erro ao remover documento: ${filePath}`, error.message);
      return false;
    }
  }

  /**
   * Processa um objeto de documentos anexos (attached_documents)
   * Salva novos documentos (base64) e mantém referências existentes (paths)
   */
  static async processAttachedDocuments(
    documents: Record<string, any>,
    providerId: number,
    existingDocuments?: Record<string, any>
  ): Promise<Record<string, string>> {
    const processedDocs: Record<string, string> = {};
    const oldDocumentsToDelete: string[] = [];

    for (const [key, value] of Object.entries(documents)) {
      if (typeof value !== 'string') continue;

      // Se é base64, processar e salvar
      if (this.isBase64Document(value) && value.includes(';base64,')) {
        // Se existe documento antigo com a mesma chave, marcar para remoção
        if (existingDocuments && existingDocuments[key] && typeof existingDocuments[key] === 'string') {
          if (!existingDocuments[key].includes(';base64,')) {
            oldDocumentsToDelete.push(existingDocuments[key]);
          }
        }

        // Salvar novo documento
        const filePath = await this.saveBase64Document(value, providerId, key);
        processedDocs[key] = filePath;
      } else {
        // Se já é um caminho (não base64), manter como está
        processedDocs[key] = value;
      }
    }

    // Remover documentos antigos que foram substituídos
    for (const oldPath of oldDocumentsToDelete) {
      await this.deleteDocument(oldPath);
    }

    return processedDocs;
  }

  /**
   * Processa o campo license_copy (documento único)
   */
  static async processLicenseCopy(
    licenseCopy: string,
    providerId: number,
    existingLicenseCopy?: string
  ): Promise<string | null> {
    if (!licenseCopy || typeof licenseCopy !== 'string') {
      return null;
    }

    // Se é base64, processar e salvar
    if (this.isBase64Document(licenseCopy) && licenseCopy.includes(';base64,')) {
      // Remover documento antigo se existir
      if (existingLicenseCopy && !existingLicenseCopy.includes(';base64,')) {
        await this.deleteDocument(existingLicenseCopy);
      }

      // Salvar novo documento
      return await this.saveBase64Document(licenseCopy, providerId, 'license_copy');
    }

    // Se já é um caminho, retornar como está
    return licenseCopy;
  }

  /**
   * Remove todos os documentos de um provider (para soft delete completo)
   */
  static async deleteAllProviderDocuments(providerId: number): Promise<void> {
    const uploadDir = this.getUploadDirectory();
    const pattern = `provider_${providerId}_`;

    try {
      if (!fs.existsSync(uploadDir)) return;

      const files = await fs.promises.readdir(uploadDir);
      const providerFiles = files.filter(f => f.startsWith(pattern));

      for (const file of providerFiles) {
        const fullPath = path.join(uploadDir, file);
        await fs.promises.unlink(fullPath);
      }
    } catch (error) {
      console.error(`Erro ao remover documentos do provider ${providerId}:`, error.message);
    }
  }
}

