import { Module } from '@nestjs/common';
import { Client, Connection } from '@temporalio/client';
import { TemporalService } from './temporal.service';

@Module({
    providers: [
        {
            provide: Client,
            useFactory: async () => {
                const connection = await Connection.connect({
                    address: 'localhost:7233',
                });

                return new Client({ connection });
            },
        },
        TemporalService,
    ],
    exports: [TemporalService],
})
export class TemporalModule { }
