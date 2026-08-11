import { Transform } from 'class-transformer';
import { DateUtil } from '../utils/date.util';

export function MozambiqueDate() {
  return Transform(({ value }) => {
    if (!value) return value;
    
    if (typeof value === 'string') {
      try {
        if (!DateUtil.isValidDate(value)) {
          return value;
        }
        return DateUtil.fromFrontendDate(value);
      } catch (error) {
        return value;
      }
    }
    
    if (value instanceof Date) {
      return value;
    }
    
    return value;
  });
}


export function MozambiqueDateResponse() {
  return Transform(({ value }) => {
    if (!value) return value;
    
    if (value instanceof Date) {
      return DateUtil.fromDatabase(value);
    }
    
    return value;
  });
}
