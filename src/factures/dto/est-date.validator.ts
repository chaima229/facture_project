import { registerDecorator } from 'class-validator';
import type { ValidationOptions } from 'class-validator';
import { estDateValide } from '../calculs.js';

/** Valide une vraie date au format AAAA-MM-JJ. */
export function EstDate(options?: ValidationOptions): PropertyDecorator {
  return (object, propertyName) => {
    registerDecorator({
      name: 'estDate',
      target: object.constructor,
      propertyName: propertyName as string,
      options: {
        message: '$property doit être une date valide au format AAAA-MM-JJ',
        ...options,
      },
      validator: {
        validate: (valeur: unknown) =>
          typeof valeur === 'string' && estDateValide(valeur),
      },
    });
  };
}
