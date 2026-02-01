import { Controller, Get, Param } from '@nestjs/common';
import fetch from 'node-fetch';
import { getDirectusAccessToken } from '../directus';

@Controller('tickets')
export class TicketsController {

    @Get(':bookid')
    async getTicketstype(@Param('bookid') bookid: string) {
        const token = await getDirectusAccessToken();
        const res = await fetch(
            `${process.env.DIRECTUS_URL}/items/tickets?filter[booking][_eq]=${bookid}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            }
        );

        const text = await res.text(); 
        console.log('DIRECTUS RESPONSE STATUS:', text);
        try {
            const json = JSON.parse(text);
            console.log('DIRECTUS RESPONSE STATUS:', json);
            return json.data; 
        } catch (e) {
            console.error('DIRECTUS RESPONSE (NOT JSON):', text);
            throw e;
        }
    }
}
