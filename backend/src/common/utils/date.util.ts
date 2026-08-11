import * as moment from 'moment-timezone';

// Timezone padrão para Moçambique
export const MOZAMBIQUE_TIMEZONE = 'Africa/Maputo';

/**
 * Utilitários para manipulação consistente de datas com timezone de Moçambique
 */
export class DateUtil {
  /**
   * Converte uma data para o timezone de Moçambique
   */
  static toMozambiqueTime(date: Date | string): moment.Moment {
    return moment.tz(date, MOZAMBIQUE_TIMEZONE);
  }

  /**
   * Converte uma data para UTC preservando o timezone de Moçambique
   */
  static mozambiqueToUtc(date: Date | string): Date {
    return moment.tz(date, MOZAMBIQUE_TIMEZONE).utc().toDate();
  }

  /**
   * Converte uma data UTC para o timezone de Moçambique
   */
  static utcToMozambique(date: Date | string): moment.Moment {
    return moment.utc(date).tz(MOZAMBIQUE_TIMEZONE);
  }

  /**
   * Obtém a data atual no timezone de Moçambique
   */
  static now(): moment.Moment {
    return moment.tz(MOZAMBIQUE_TIMEZONE);
  }

  /**
   * Obtém a data atual no timezone de Moçambique como Date object
   */
  static nowAsDate(): Date {
    return moment.tz(MOZAMBIQUE_TIMEZONE).toDate();
  }

  /**
   * Formata uma data para string no formato ISO com timezone de Moçambique
   */
  static formatToIso(date: Date | string): string {
    return moment.tz(date, MOZAMBIQUE_TIMEZONE).format();
  }

  /**
   * Formata uma data para string no formato YYYY-MM-DD
   */
  static formatToDateString(date: Date | string): string {
    return moment.tz(date, MOZAMBIQUE_TIMEZONE).format('YYYY-MM-DD');
  }

  /**
   * Formata uma data para string no formato HH:mm:ss
   */
  static formatToTimeString(date: Date | string): string {
    return moment.tz(date, MOZAMBIQUE_TIMEZONE).format('HH:mm:ss');
  }

  /**
   * Valida se uma string é uma data válida
   */
  static isValidDate(dateString: string): boolean {
    // Aceita formato YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return moment(dateString, 'YYYY-MM-DD', true).isValid();
    }
    
    // Aceita formato ISO 8601
    return moment(dateString, moment.ISO_8601, true).isValid();
  }

  /**
   * Converte string de data do frontend (assumindo timezone de Moçambique) para Date
   */
  static fromFrontendDate(dateString: string): Date {
    if (!dateString || typeof dateString !== 'string') {
      throw new Error('Data inválida: string vazia ou tipo inválido');
    }

    // Se a string já contém timezone, respeita
    if (dateString.includes('T') && (dateString.includes('+') || dateString.includes('Z'))) {
      const parsed = moment.tz(dateString, MOZAMBIQUE_TIMEZONE);
      if (!parsed.isValid()) {
        throw new Error(`Data inválida: ${dateString}`);
      }
      return parsed.toDate();
    }
    
    // Se é apenas data (YYYY-MM-DD), assume timezone de Moçambique
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      const parsed = moment.tz(dateString, 'YYYY-MM-DD', MOZAMBIQUE_TIMEZONE);
      if (!parsed.isValid()) {
        throw new Error(`Data inválida: ${dateString}`);
      }
      return parsed.toDate();
    }
    
    // Para outros formatos, tenta parsear assumindo timezone de Moçambique
    const parsed = moment.tz(dateString, MOZAMBIQUE_TIMEZONE);
    if (!parsed.isValid()) {
      throw new Error(`Data inválida: ${dateString}`);
    }
    return parsed.toDate();
  }

  /**
   * Converte uma data para ser salva no banco (sempre em UTC)
   */
  static toDatabase(date: Date | string): Date {
    if (typeof date === 'string') {
      return this.fromFrontendDate(date);
    }
    return date;
  }

  /**
   * Converte uma data do banco para resposta (timezone de Moçambique)
   */
  static fromDatabase(date: Date): string {
    return moment.tz(date, MOZAMBIQUE_TIMEZONE).format();
  }

  /**
   * Verifica se uma data está no passado (considerando timezone de Moçambique)
   */
  static isInPast(date: Date | string): boolean {
    const dateInMoz = moment.tz(date, MOZAMBIQUE_TIMEZONE);
    const nowInMoz = moment.tz(MOZAMBIQUE_TIMEZONE);
    return dateInMoz.isBefore(nowInMoz, 'day');
  }

  /**
   * Verifica se uma data está no futuro (considerando timezone de Moçambique)
   */
  static isInFuture(date: Date | string): boolean {
    const dateInMoz = moment.tz(date, MOZAMBIQUE_TIMEZONE);
    const nowInMoz = moment.tz(MOZAMBIQUE_TIMEZONE);
    return dateInMoz.isAfter(nowInMoz, 'day');
  }

  /**
   * Adiciona dias a uma data no timezone de Moçambique
   */
  static addDays(date: Date | string, days: number): Date {
    return moment.tz(date, MOZAMBIQUE_TIMEZONE).add(days, 'days').toDate();
  }

  /**
   * Subtrai dias de uma data no timezone de Moçambique
   */
  static subtractDays(date: Date | string, days: number): Date {
    return moment.tz(date, MOZAMBIQUE_TIMEZONE).subtract(days, 'days').toDate();
  }
}
