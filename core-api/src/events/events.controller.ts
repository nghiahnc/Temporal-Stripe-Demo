import { Controller, Get } from '@nestjs/common';
import fetch from 'node-fetch';
import { getDirectusAccessToken } from '../directus';
@Controller('events')
export class EventsController {
    @Get()
    async getEvents() {
        const token = await getDirectusAccessToken();
        const res = await fetch(
            `${process.env.DIRECTUS_URL}/items/events`,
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
