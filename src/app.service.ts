//---------------------------------------------------------------------------------------------------------------------

import { Injectable } from '@nestjs/common';

//---------------------------------------------------------------------------------------------------------------------

@Injectable()
class AppService {
  getHello(): string {
    return 'Upload PDFs API is running!';
  }
}

export { AppService };
