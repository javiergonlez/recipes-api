//---------------------------------------------------------------------------------------------------------------------

//---------------------------------------------------------------------------------------------------------------------

type UploadType = 'pdf' | 'link' | 'cuir';

type ErrorType = 'duplicate' | 'validation' | 'processing' | 'unknown';

type UploadItem = {
  content: string;
  metadata?: {
    createdAt?: string;
  };
  description?: string;
};

type APIRequest = {
  token: string;
  data: UploadItem[];
};

type APIResponseItem = {
  id: string;
  type: UploadType;
  result: 'uploaded' | 'error';
  content?: string;
  error?: string;
  metadata?:
    | {
        filename: string;
        mimetype: string;
        uploadedAt: Date;
      }
    | {
        url: string;
        uploadedAt: Date;
      }
    | {
        cuir: string;
        uploadedAt: Date;
        parsedCuir?: {
          number: string;
          platform: number;
          repository: number;
          jurisdiction: number;
          jurisdictionName: string;
          typeNumber: number;
          type: number;
          typeName: string;
          subtype: number;
          subtypeName: string;
          group: string;
          itemNumber: number;
        };
      };
};

type APIResponse = {
  results: APIResponseItem[];
  errors?: ErrorItem[];
};

type UploadResult = {
  id: string;
  filename: string;
  mimetype: string;
  uploadedAt: Date;
};

type LinkResult = {
  url: string;
  isValid: boolean;
  uploadedAt: Date;
};

type CuirResult = {
  cuir: string;
  isValid: boolean;
  uploadedAt: Date;
};

type ValidationResult = {
  isValid: boolean;
  error?: string;
};

type ErrorItem = {
  content: string;
  description: string;
  type: ErrorType;
};

export type {
  UploadType,
  ErrorType,
  UploadItem,
  APIRequest,
  APIResponseItem,
  APIResponse,
  UploadResult,
  LinkResult,
  CuirResult,
  ValidationResult,
  ErrorItem,
};
