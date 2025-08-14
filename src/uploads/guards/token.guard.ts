//---------------------------------------------------------------------------------------------------------------------

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { DatabaseService } from '../../services/database.service';
import { Request } from 'express';
import { Token } from 'src/entities/token.entity';
import { UploadFileDto } from '../dto/upload-file.dto';

//---------------------------------------------------------------------------------------------------------------------

interface AuthenticatedRequest extends Request {
  tokenEntity: {
    id: string;
    token: string;
    clientId: string;
    client: {
      id: string;
      name: string;
      email: string;
    };
  };
}

interface RequestWithBody extends Request {
  body: Partial<UploadFileDto>;
}

@Injectable()
class TokenGuard implements CanActivate {
  constructor(private readonly databaseService: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: AuthenticatedRequest = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    const body: Partial<UploadFileDto> = (request as RequestWithBody).body;

    if (!body || !body.token) {
      throw new UnauthorizedException('Token is required in request body');
    }

    const token: string = body.token;

    if (typeof token !== 'string' || !token.trim()) {
      throw new UnauthorizedException('Token must be a non-empty string');
    }

    const tokenEntity: Token | null =
      await this.databaseService.findTokenByValue(token.trim());

    if (!tokenEntity) {
      throw new UnauthorizedException('Invalid token');
    }

    if (tokenEntity.expiresAt && tokenEntity.expiresAt < new Date()) {
      throw new UnauthorizedException('Token has expired');
    }

    request.tokenEntity = {
      id: tokenEntity.id,
      token: tokenEntity.token,
      clientId: tokenEntity.clientId,
      client: {
        id: tokenEntity.client.id,
        name: tokenEntity.client.name,
        email: tokenEntity.client.email,
      },
    };

    return true;
  }
}

export { TokenGuard };
