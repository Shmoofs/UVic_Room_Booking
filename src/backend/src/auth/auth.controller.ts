import { All, Controller, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { auth } from '../utils/auth';

@Controller('api/auth')
export class AuthController {
  @All('*')
  async handler(@Req() request: Request, @Res() response: Response) {
    // Construct the full URL
    const protocol = request.protocol;
    const host = request.get('host');
    const fullUrl = `${protocol}://${host}${request.url}`;
    
    // Create a web request from the Express request
    const webRequest = new Request(fullUrl, {
      method: request.method,
      headers: request.headers as any,
      body: request.method !== 'GET' && request.method !== 'HEAD' ? JSON.stringify(request.body) : undefined,
    });

    const authResponse = await auth.handler(webRequest);
    
    // Set response headers
    authResponse.headers.forEach((value, key) => {
      response.setHeader(key, value);
    });
    
    // Set status and send response
    response.status(authResponse.status);
    const responseBody = await authResponse.text();
    
    try {
      const jsonBody = JSON.parse(responseBody);
      return response.json(jsonBody);
    } catch {
      return response.send(responseBody);
    }
  }
}