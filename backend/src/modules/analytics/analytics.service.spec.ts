import { AnalyticsService } from './analytics.service';
import { AnalyticsPeriod } from './dto/analytics-period.dto';

type QueryBuilderMock = {
  selects: Array<[string, string?]>;
  joins: Array<[string, string, string]>;
  select: (selection: string, alias?: string) => QueryBuilderMock;
  addSelect: (selection: string, alias?: string) => QueryBuilderMock;
  leftJoin: (table: string, alias: string, condition: string) => QueryBuilderMock;
  where: (...args: any[]) => QueryBuilderMock;
  andWhere: (...args: any[]) => QueryBuilderMock;
  groupBy: (...args: any[]) => QueryBuilderMock;
  orderBy: (...args: any[]) => QueryBuilderMock;
  limit: (...args: any[]) => QueryBuilderMock;
  getRawMany: () => Promise<any[]>;
};

const createQueryBuilderMock = (): QueryBuilderMock => {
  const qb: QueryBuilderMock = {
    selects: [],
    joins: [],
    select(selection: string, alias?: string) {
      this.selects.push([selection, alias]);
      return this;
    },
    addSelect(selection: string, alias?: string) {
      this.selects.push([selection, alias]);
      return this;
    },
    leftJoin(table: string, alias: string, condition: string) {
      this.joins.push([table, alias, condition]);
      return this;
    },
    where() {
      return this;
    },
    andWhere() {
      return this;
    },
    groupBy() {
      return this;
    },
    orderBy() {
      return this;
    },
    limit() {
      return this;
    },
    async getRawMany() {
      return [];
    },
  };

  return qb;
};

describe('AnalyticsService.getViewsAnalytics', () => {
  it('não referencia country.flag; usa country.code como country_flag', async () => {
    const metricQbs: QueryBuilderMock[] = [];

    const metricRepository: any = {
      count: jest.fn(async () => 0),
      createQueryBuilder: jest.fn(() => {
        const qb = createQueryBuilderMock();
        metricQbs.push(qb);
        return qb;
      }),
    };

    const bookingRepository: any = {
      createQueryBuilder: jest.fn(() => createQueryBuilderMock()),
    };

    const service = new AnalyticsService(
      metricRepository,
      bookingRepository,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await service.getViewsAnalytics({
      period: AnalyticsPeriod.CUSTOM,
      start_date: '2024-01-01',
      end_date: '2024-12-31',
    } as any);

    const qbWithCountryJoin = metricQbs.find((qb) => qb.joins.some(([table, alias]) => table === 'countries' && alias === 'country'));
    expect(qbWithCountryJoin).toBeTruthy();

    const hasCountryCodeAsFlag = qbWithCountryJoin!.selects.some(([selection, alias]) => selection === 'country.code' && alias === 'country_flag');
    expect(hasCountryCodeAsFlag).toBe(true);

    const hasCountryFlagColumn = qbWithCountryJoin!.selects.some(([selection]) => selection === 'country.flag');
    expect(hasCountryFlagColumn).toBe(false);
  });
});

