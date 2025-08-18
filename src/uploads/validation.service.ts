//---------------------------------------------------------------------------------------------------------------------

import type { UploadItem, UploadType, ValidationResult } from '../types';

import { Injectable, BadRequestException } from '@nestjs/common';
import { base64UrlSafeToBuffer } from '../utils/base64.utils';

//---------------------------------------------------------------------------------------------------------------------

@Injectable()
class ValidationService {
  private readonly URL_REGEX: RegExp =
    /^https?:\/\/(www\.)?[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z]{2,24})+(\/[^\s]*)?$/;
  private readonly NUMBER_REGEX: RegExp = /^\d{54}$/;

  validateLink(url: string): boolean {
    return this.URL_REGEX.test(url);
  }

  validateNumber(number: string): boolean {
    return this.NUMBER_REGEX.test(number);
  }

  validatePdfContent(content: string): boolean {
    if (!content || 'string' !== typeof content) {
      return false;
    }
    try {
      const decoded: Buffer = base64UrlSafeToBuffer(content);

      // Verificar que los primeros bytes correspondan a un PDF
      const pdfHeader: string = Buffer.from(decoded.subarray(0, 4)).toString(
        'ascii',
      );

      return '%PDF' === pdfHeader;
    } catch {
      return false;
    }
  }

  validateContent(type: UploadType, content: string): boolean {
    switch (type) {
      case 'pdf':
        return this.validatePdfContent(content);
      case 'link':
        return this.validateLink(content);
      case 'cuir':
        return this.validateNumber(content);
      default:
        return false;
    }
  }

  validateRequest(data: UploadItem[]): void {
    if (!data || data.length === 0) {
      throw new BadRequestException('At least one item must be provided');
    }
  }

  validateItem(item: UploadItem): ValidationResult {
    if (!item.content) {
      return { isValid: false, error: 'Content is required' };
    }
    return { isValid: true };
  }
}

export { ValidationService };
