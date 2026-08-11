import { registerDecorator, ValidationOptions, ValidationArguments } from 'class-validator';
import { DateUtil } from '../utils/date.util';

export function IsFlexibleDateString(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isFlexibleDateString',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any, args: ValidationArguments) {
          if (!value) return true; 
          
          if (typeof value !== 'string') {
            return false;
          }
          
          // Check if it's a valid date using our improved DateUtil
          return DateUtil.isValidDate(value);
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be a valid date string (YYYY-MM-DD or ISO 8601)`;
        },
      },
    });
  };
}