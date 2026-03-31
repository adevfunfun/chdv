import { Response } from 'express';
import { ReportsService } from './reports.service';
export declare class ReportsController {
    private readonly reports;
    constructor(reports: ReportsService);
    rooms(res: Response): Promise<void>;
    billings(res: Response): Promise<void>;
}
