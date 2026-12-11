/**
 * Supabase DB 타입 (my-assets · Step 2~3 스키마 기준)
 *
 * 자동 생성 타입보다 엄격합니다.
 *  - 정해진 값만 허용하는 컬럼(kind, entry_type 등)은 string 이 아니라 유니온 타입
 *  - View 컬럼은 실제로 비어 있을 수 있는 것만 null
 *  - DB 가 채우는 컬럼(user_id, created_at, updated_at, seq, legacy_*)은 입력·수정 타입에서 제외
 *  - 앱이 쓸 수 없는 테이블(market_rates, price_quotes, job_runs)은 Insert/Update 가 never
 *
 * DB 스키마를 바꾸면 이 파일도 함께 고쳐야 합니다.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

/** 'YYYY-MM-DD' (한국 날짜) */
export type DateString = string
/** 그 달 1일 'YYYY-MM-01' */
export type MonthString = string

/* ── 정해진 값 ─────────────────────────────────────────── */
export type AccountKind = 'checking' | 'cma' | 'deposit' | 'savings' | 'subscription' | 'brokerage' | 'prepaid'
export type BrokerageType = 'general' | 'isa' | 'pension' | 'irp' | 'gold' | 'overseas'
export type Currency = 'KRW' | 'USD'
export type CashEntryType = 'set' | 'deposit' | 'withdraw' | 'buy' | 'sell' | 'fx' | 'interest' | 'dividend' | 'fee_tax'
export type PaymentMethodKind = 'credit' | 'debit' | 'prepaid' | 'cash' | 'transfer' | 'pay'
export type CategoryKind = 'expense' | 'income' | 'transfer'
export type RecurringCycle = 'monthly' | 'yearly'
export type TransactionKind = 'expense' | 'income'
export type TransactionSource = 'manual' | 'import' | 'receipt' | 'card_alert' | 'salary' | 'recurring' | 'sheet'
export type Market = 'KRX' | 'US' | 'GOLD' | 'OTHER'
export type AssetType = 'stock' | 'etf' | 'fund' | 'bond' | 'gold' | 'other'
export type AssetClass = 'equity' | 'bond' | 'gold' | 'reit' | 'other'
export type TradeSide = 'buy' | 'sell'
export type TradePlanType = 'regular' | 'one_off'
export type LoanKind = 'mortgage' | 'jeonse' | 'credit' | 'overdraft' | 'car' | 'card_installment' | 'other'
export type RateType = 'fixed' | 'variable'
export type RepayMethod = 'equal_principal' | 'equal_payment' | 'bullet'
export type QuoteMarket = 'KRX' | 'US'
export type JobName = 'import' | 'prices' | 'recurring' | 'loan_payments' | 'snapshot' | 'backup'
export type JobState = 'ok' | 'partial' | 'error'
export type AlertStatus = 'recorded' | 'matched' | 'canceled' | 'unread' | 'dismissed'
export type AlertKind = 'approve' | 'cancel' | 'decline'
export type PriceSource = 'auto' | 'manual' | 'none'
/** 추이의 한 점이 어디서 왔는지: 앱 월말 기록 · 시트 값 · 거꾸로 계산한 추정 · 지금 */
export type TrendBasis = 'app' | 'sheet' | 'estimate' | 'live'
export type CategorySection = 'income' | 'saving' | 'fixed' | 'variable'
export type TransferSource = 'manual' | 'import' | 'recurring' | 'estimate' | 'bank_alert' | 'sheet'
export type TagColor = 'gray' | 'blue' | 'green' | 'orange' | 'red' | 'purple'
export type BudgetScope = 'total' | 'category' | 'payment_method'

/* ── DB ────────────────────────────────────────────────── */

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.1'
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          id: string
          user_id: string
          legacy_id: string | null
          legacy_wallet_id: string | null
          legacy_broker_id: string | null
          kind: AccountKind
          institution: string
          name: string
          nickname: string | null
          last4: string | null
          brokerage_type: BrokerageType | null
          opened_on: DateString | null
          matures_on: DateString | null
          interest_rate: number | null
          tax_rate: number | null
          monthly_amount: number | null
          trade_fee_rate: number | null
          is_emergency: boolean
          rebalance: boolean | null
          purpose: string | null
          is_primary: boolean
          is_active: boolean
          maturity_alert_on: DateString | null
          memo: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: AccountKind
          institution: string
          name: string
          nickname?: string | null
          last4?: string | null
          brokerage_type?: BrokerageType | null
          opened_on?: DateString | null
          matures_on?: DateString | null
          interest_rate?: number | null
          tax_rate?: number | null
          monthly_amount?: number | null
          trade_fee_rate?: number | null
          is_emergency?: boolean
          rebalance?: boolean | null
          purpose?: string | null
          is_primary?: boolean
          is_active?: boolean
          maturity_alert_on?: DateString | null
          memo?: string | null
        }
        Update: {
          kind?: AccountKind
          institution?: string
          name?: string
          nickname?: string | null
          last4?: string | null
          brokerage_type?: BrokerageType | null
          opened_on?: DateString | null
          matures_on?: DateString | null
          interest_rate?: number | null
          tax_rate?: number | null
          monthly_amount?: number | null
          trade_fee_rate?: number | null
          is_emergency?: boolean
          rebalance?: boolean | null
          purpose?: string | null
          is_primary?: boolean
          is_active?: boolean
          maturity_alert_on?: DateString | null
          memo?: string | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          user_id: string
          key: string
          value: Json
          note: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          key: string
          value: Json
          note?: string | null
        }
        Update: {
          key?: string
          value?: Json
          note?: string | null
        }
        Relationships: []
      }
      budgets: {
        Row: {
          id: string
          user_id: string
          category_id: string | null
          payment_method_id: string | null
          monthly_amount: number
          include_linked_account: boolean
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          category_id?: string | null
          payment_method_id?: string | null
          monthly_amount: number
          include_linked_account?: boolean
        }
        Update: {
          category_id?: string | null
          payment_method_id?: string | null
          monthly_amount?: number
          include_linked_account?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'budgets_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'budgets_payment_method_id_fkey'
            columns: ['payment_method_id']
            isOneToOne: false
            referencedRelation: 'payment_methods'
            referencedColumns: ['id']
          },
        ]
      }
      card_alerts: {
        Row: {
          id: string
          user_id: string
          received_at: string
          fingerprint: string
          app: string | null
          title: string | null
          body: string | null
          status: AlertStatus
          kind: AlertKind | null
          issuer: string | null
          last4: string | null
          amount: number | null
          occurred_on: DateString | null
          occurred_time: string | null
          merchant: string | null
          installment: string | null
          cumulative: number | null
          payment_method_id: string | null
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: never
        Update: { status?: 'dismissed' }
        Relationships: []
      }
      cash_entries: {
        Row: {
          id: string
          seq: number
          user_id: string
          legacy_id: string | null
          account_id: string
          currency: Currency
          entry_date: DateString
          entry_type: CashEntryType
          amount: number
          fx_rate: number | null
          trade_id: string | null
          memo: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          account_id: string
          currency?: Currency
          entry_date: DateString
          entry_type: CashEntryType
          amount: number
          fx_rate?: number | null
          trade_id?: string | null
          memo?: string | null
        }
        Update: {
          account_id?: string
          currency?: Currency
          entry_date?: DateString
          entry_type?: CashEntryType
          amount?: number
          fx_rate?: number | null
          trade_id?: string | null
          memo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'cash_entries_account_id_fkey'
            columns: ['account_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cash_entries_trade_id_fkey'
            columns: ['trade_id']
            isOneToOne: false
            referencedRelation: 'trades'
            referencedColumns: ['id']
          },
        ]
      }
      categories: {
        Row: {
          id: string
          user_id: string
          kind: CategoryKind
          name: string
          sort_order: number
          is_active: boolean
          created_at: string
          updated_at: string
          /** 대분류. 비어 있으면 이 분류가 대분류 */
          parent_id: string | null
          /** 수입 · 저축·상환 · 고정지출 · 비고정지출. 소분류는 대분류를 따름 */
          section: CategorySection
          /** 카드 알림이 처음 가는 가게를 넣는 분류 (하나뿐) */
          is_default: boolean
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: CategoryKind
          name: string
          sort_order?: number
          is_active?: boolean
          parent_id?: string | null
          section?: CategorySection
          is_default?: boolean
        }
        Update: {
          kind?: CategoryKind
          name?: string
          sort_order?: number
          is_active?: boolean
          parent_id?: string | null
          section?: CategorySection
          is_default?: boolean
        }
        Relationships: []
      }
      holdings: {
        Row: {
          id: string
          user_id: string
          legacy_id: string | null
          account_id: string
          market: Market
          symbol: string
          name: string
          asset_type: AssetType
          asset_class: AssetClass
          currency: Currency
          opening_quantity: number
          opening_avg_price: number
          opening_fx_rate: number
          manual_price: number | null
          is_active: boolean
          memo: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          account_id: string
          market: Market
          symbol: string
          name: string
          asset_type: AssetType
          asset_class: AssetClass
          currency: Currency
          opening_quantity?: number
          opening_avg_price?: number
          opening_fx_rate?: number
          manual_price?: number | null
          is_active?: boolean
          memo?: string | null
        }
        Update: {
          account_id?: string
          market?: Market
          symbol?: string
          name?: string
          asset_type?: AssetType
          asset_class?: AssetClass
          currency?: Currency
          opening_quantity?: number
          opening_avg_price?: number
          opening_fx_rate?: number
          manual_price?: number | null
          is_active?: boolean
          memo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'holdings_account_id_fkey'
            columns: ['account_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id']
          },
        ]
      }
      job_runs: {
        Row: {
          id: number
          user_id: string
          job: JobName
          status: JobState
          detail: Json
          created_at: string
        }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: []
      }
      loan_payments: {
        Row: {
          id: string
          user_id: string
          legacy_id: string | null
          loan_id: string
          paid_on: DateString
          principal: number
          interest: number
          is_auto: boolean
          memo: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          loan_id: string
          paid_on: DateString
          principal?: number
          interest?: number
          is_auto?: boolean
          memo?: string | null
        }
        Update: {
          loan_id?: string
          paid_on?: DateString
          principal?: number
          interest?: number
          is_auto?: boolean
          memo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'loan_payments_loan_id_fkey'
            columns: ['loan_id']
            isOneToOne: false
            referencedRelation: 'loans'
            referencedColumns: ['id']
          },
        ]
      }
      loans: {
        Row: {
          id: string
          user_id: string
          legacy_id: string | null
          kind: LoanKind
          lender: string
          name: string
          principal: number
          interest_rate: number
          rate_type: RateType
          repay_method: RepayMethod
          monthly_amount: number
          payment_day: number | null
          started_on: DateString | null
          matures_on: DateString | null
          fixed_until: DateString | null
          auto_record: boolean
          payment_method_id: string | null
          memo: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: LoanKind
          lender: string
          name: string
          principal: number
          interest_rate?: number
          rate_type?: RateType
          repay_method: RepayMethod
          monthly_amount?: number
          payment_day?: number | null
          started_on?: DateString | null
          matures_on?: DateString | null
          fixed_until?: DateString | null
          auto_record?: boolean
          payment_method_id?: string | null
          memo?: string | null
        }
        Update: {
          kind?: LoanKind
          lender?: string
          name?: string
          principal?: number
          interest_rate?: number
          rate_type?: RateType
          repay_method?: RepayMethod
          monthly_amount?: number
          payment_day?: number | null
          started_on?: DateString | null
          matures_on?: DateString | null
          fixed_until?: DateString | null
          auto_record?: boolean
          payment_method_id?: string | null
          memo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'loans_payment_method_id_fkey'
            columns: ['payment_method_id']
            isOneToOne: false
            referencedRelation: 'payment_methods'
            referencedColumns: ['id']
          },
        ]
      }
      market_rates: {
        Row: {
          rate_date: DateString
          usd_krw: number | null
          gold_usd_oz: number | null
          gold_krw_g: number | null
          gold_krw_don: number | null
          gold_krw_g_domestic: number | null
          source: string | null
          recorded_at: string
        }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: []
      }
      net_worth_snapshots: {
        Row: {
          user_id: string
          month: MonthString
          recorded_on: DateString
          total_assets: number
          total_debt: number
          net_worth: number
          cash: number
          investment: number
          real_estate: number
          investment_cost: number | null
          investment_profit: number | null
          note: string | null
          created_at: string
          updated_at: string
          /** 비어 있음 = 앱 기록, sheet = 시트(자산관리 탭)에서 옮긴 값 */
          basis: 'sheet' | null
        }
        ComputedFields: never
        Insert: {
          month: MonthString
          recorded_on: DateString
          total_assets: number
          total_debt: number
          net_worth: number
          cash: number
          investment: number
          real_estate: number
          investment_cost?: number | null
          investment_profit?: number | null
          note?: string | null
        }
        Update: {
          month?: MonthString
          recorded_on?: DateString
          total_assets?: number
          total_debt?: number
          net_worth?: number
          cash?: number
          investment?: number
          real_estate?: number
          investment_cost?: number | null
          investment_profit?: number | null
          note?: string | null
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          id: string
          user_id: string
          legacy_id: string | null
          kind: PaymentMethodKind
          name: string
          issuer: string | null
          product_name: string | null
          last4: string | null
          account_id: string | null
          billing_day: number | null
          cycle_month_offset: number | null
          cycle_start_day: number | null
          monthly_target: number | null
          annual_fee: number | null
          benefits: string[]
          purpose: string | null
          is_primary: boolean
          is_active: boolean
          color: string | null
          memo: string | null
          created_at: string
          updated_at: string
          sort_order: number
          /** 카드 알림에서 이 카드를 알아보는 이름 ('토스뱅크 체크카드', 재발급 전 끝자리 등) */
          alert_aliases: string[]
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: PaymentMethodKind
          sort_order?: number
          alert_aliases?: string[]
          name: string
          issuer?: string | null
          product_name?: string | null
          last4?: string | null
          account_id?: string | null
          billing_day?: number | null
          cycle_month_offset?: number | null
          cycle_start_day?: number | null
          monthly_target?: number | null
          annual_fee?: number | null
          benefits?: string[]
          purpose?: string | null
          is_primary?: boolean
          is_active?: boolean
          color?: string | null
          memo?: string | null
        }
        Update: {
          kind?: PaymentMethodKind
          name?: string
          issuer?: string | null
          product_name?: string | null
          last4?: string | null
          account_id?: string | null
          billing_day?: number | null
          cycle_month_offset?: number | null
          cycle_start_day?: number | null
          monthly_target?: number | null
          annual_fee?: number | null
          benefits?: string[]
          purpose?: string | null
          is_primary?: boolean
          is_active?: boolean
          color?: string | null
          memo?: string | null
          sort_order?: number
          alert_aliases?: string[]
        }
        Relationships: [
          {
            foreignKeyName: 'payment_methods_account_id_fkey'
            columns: ['account_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id']
          },
        ]
      }
      price_quotes: {
        Row: {
          market: QuoteMarket
          symbol: string
          quote_date: DateString
          price: number
          source: string | null
          quoted_at: string
        }
        ComputedFields: never
        Insert: never
        Update: never
        Relationships: []
      }
      properties: {
        Row: {
          id: string
          user_id: string
          legacy_id: string | null
          name: string
          address: string | null
          area_label: string | null
          is_active: boolean
          memo: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          address?: string | null
          area_label?: string | null
          is_active?: boolean
          memo?: string | null
        }
        Update: {
          name?: string
          address?: string | null
          area_label?: string | null
          is_active?: boolean
          memo?: string | null
        }
        Relationships: []
      }
      property_prices: {
        Row: {
          id: string
          user_id: string
          legacy_id: string | null
          property_id: string
          priced_on: DateString
          price: number
          source: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          property_id: string
          priced_on: DateString
          price: number
          source?: string | null
        }
        Update: {
          property_id?: string
          priced_on?: DateString
          price?: number
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'property_prices_property_id_fkey'
            columns: ['property_id']
            isOneToOne: false
            referencedRelation: 'properties'
            referencedColumns: ['id']
          },
        ]
      }
      recurring_rules: {
        Row: {
          id: string
          user_id: string
          legacy_id: string | null
          kind: CategoryKind
          category_id: string
          title: string
          amount: number
          payment_method_id: string | null
          day_of_month: number
          cycle: RecurringCycle
          start_month: MonthString
          end_month: MonthString | null
          change_month: MonthString | null
          change_amount: number | null
          last_month: MonthString | null
          is_active: boolean
          memo: string | null
          created_at: string
          updated_at: string
          from_account_id: string | null
          to_account_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: CategoryKind
          category_id: string
          title: string
          amount: number
          payment_method_id?: string | null
          day_of_month: number
          cycle?: RecurringCycle
          start_month: MonthString
          end_month?: MonthString | null
          change_month?: MonthString | null
          change_amount?: number | null
          last_month?: MonthString | null
          is_active?: boolean
          memo?: string | null
          from_account_id?: string | null
          to_account_id?: string | null
        }
        Update: {
          kind?: CategoryKind
          category_id?: string
          title?: string
          amount?: number
          payment_method_id?: string | null
          day_of_month?: number
          cycle?: RecurringCycle
          start_month?: MonthString
          end_month?: MonthString | null
          change_month?: MonthString | null
          change_amount?: number | null
          last_month?: MonthString | null
          is_active?: boolean
          memo?: string | null
          from_account_id?: string | null
          to_account_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'recurring_rules_category_id_kind_fkey'
            columns: ['category_id', 'kind']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id', 'kind']
          },
          {
            foreignKeyName: 'recurring_rules_payment_method_id_fkey'
            columns: ['payment_method_id']
            isOneToOne: false
            referencedRelation: 'payment_methods'
            referencedColumns: ['id']
          },
        ]
      }
      review_tags: {
        Row: {
          id: string
          user_id: string
          name: string
          color: TagColor
          sort_order: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: { id?: string; name: string; color?: TagColor; sort_order?: number; is_active?: boolean }
        Update: { name?: string; color?: TagColor; sort_order?: number; is_active?: boolean }
        Relationships: []
      }
      transfers: {
        Row: {
          id: string
          user_id: string
          legacy_id: string | null
          kind: 'transfer'
          occurred_on: DateString
          occurred_time: string | null
          /** 저축·상환 분류. 비어 있으면 저축이 아닌 단순 이동 */
          category_id: string | null
          title: string
          amount: number
          from_account_id: string | null
          to_account_id: string | null
          source: TransferSource
          recurring_rule_id: string | null
          recurring_month: MonthString | null
          needs_review: boolean
          memo: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          occurred_on: DateString
          occurred_time?: string | null
          category_id?: string | null
          title: string
          amount: number
          from_account_id?: string | null
          to_account_id?: string | null
          source?: TransferSource
          needs_review?: boolean
          memo?: string | null
        }
        Update: {
          occurred_on?: DateString
          occurred_time?: string | null
          category_id?: string | null
          title?: string
          amount?: number
          from_account_id?: string | null
          to_account_id?: string | null
          needs_review?: boolean
          memo?: string | null
        }
        Relationships: []
      }
      savings_goals: {
        Row: {
          id: string
          user_id: string
          name: string
          target_amount: number
          start_on: DateString
          end_on: DateString
          sort_order: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: { id?: string; name: string; target_amount: number; start_on: DateString; end_on: DateString; sort_order?: number; is_active?: boolean }
        Update: { name?: string; target_amount?: number; start_on?: DateString; end_on?: DateString; sort_order?: number; is_active?: boolean }
        Relationships: []
      }
      savings_goal_categories: {
        Row: { goal_id: string; category_id: string; user_id: string }
        ComputedFields: never
        Insert: { goal_id: string; category_id: string }
        Update: never
        Relationships: []
      }
      category_rules: {
        Row: {
          id: string
          user_id: string
          /** 가게 이름 정규식 (대소문자 무시) */
          pattern: string
          category_id: string
          priority: number
          is_active: boolean
          source: 'seed' | 'user'
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: { id?: string; pattern: string; category_id: string; priority?: number; is_active?: boolean }
        Update: { pattern?: string; category_id?: string; priority?: number; is_active?: boolean }
        Relationships: []
      }
      trades: {
        Row: {
          id: string
          seq: number
          user_id: string
          legacy_id: string | null
          holding_id: string
          traded_on: DateString
          side: TradeSide
          quantity: number
          price: number
          fee: number
          fx_rate: number
          plan_type: TradePlanType
          plan_set: string | null
          memo: string | null
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          holding_id: string
          traded_on: DateString
          side: TradeSide
          quantity: number
          price: number
          fee?: number
          fx_rate?: number
          plan_type?: TradePlanType
          plan_set?: string | null
          memo?: string | null
        }
        Update: {
          holding_id?: string
          traded_on?: DateString
          side?: TradeSide
          quantity?: number
          price?: number
          fee?: number
          fx_rate?: number
          plan_type?: TradePlanType
          plan_set?: string | null
          memo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'trades_holding_id_fkey'
            columns: ['holding_id']
            isOneToOne: false
            referencedRelation: 'holdings'
            referencedColumns: ['id']
          },
        ]
      }
      transactions: {
        Row: {
          id: string
          user_id: string
          legacy_id: string | null
          kind: TransactionKind
          occurred_on: DateString
          occurred_time: string | null
          category_id: string
          title: string
          amount: number
          payment_method_id: string | null
          account_id: string | null
          needs_review: boolean
          source: TransactionSource
          recurring_rule_id: string | null
          recurring_month: MonthString | null
          receipt_legacy_url: string | null
          receipt_path: string | null
          memo: string | null
          created_at: string
          updated_at: string
          review_tag_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: TransactionKind
          occurred_on: DateString
          occurred_time?: string | null
          category_id: string
          title: string
          amount: number
          payment_method_id?: string | null
          account_id?: string | null
          needs_review?: boolean
          source?: TransactionSource
          recurring_rule_id?: string | null
          recurring_month?: MonthString | null
          receipt_legacy_url?: string | null
          receipt_path?: string | null
          memo?: string | null
          review_tag_id?: string | null
        }
        Update: {
          kind?: TransactionKind
          occurred_on?: DateString
          occurred_time?: string | null
          category_id?: string
          title?: string
          amount?: number
          payment_method_id?: string | null
          account_id?: string | null
          needs_review?: boolean
          source?: TransactionSource
          recurring_rule_id?: string | null
          recurring_month?: MonthString | null
          receipt_legacy_url?: string | null
          receipt_path?: string | null
          memo?: string | null
          review_tag_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'transactions_account_id_fkey'
            columns: ['account_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'transactions_category_id_kind_fkey'
            columns: ['category_id', 'kind']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id', 'kind']
          },
          {
            foreignKeyName: 'transactions_payment_method_id_fkey'
            columns: ['payment_method_id']
            isOneToOne: false
            referencedRelation: 'payment_methods'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'transactions_recurring_rule_id_fkey'
            columns: ['recurring_rule_id']
            isOneToOne: false
            referencedRelation: 'recurring_rules'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      v_category_usage: {
        Row: { category_id: string; user_id: string; tx_count: number; month_amount: number; transfer_count: number; recurring_count: number; budget_amount: number }
        ComputedFields: never
        Relationships: []
      }
      v_payment_method_usage: {
        Row: { payment_method_id: string; user_id: string; tx_count: number; recurring_count: number; budget_amount: number; last_alert_at: string | null }
        ComputedFields: never
        Relationships: []
      }
      v_review_tag_usage: {
        Row: { review_tag_id: string; user_id: string; tx_count: number; month_amount: number }
        ComputedFields: never
        Relationships: []
      }
      v_categories: {
        Row: {
          id: string
          user_id: string
          kind: CategoryKind
          section: CategorySection
          parent_id: string | null
          group_name: string
          name: string
          label: string
          /** 하위 분류가 없음 = 거래에 붙일 수 있음 */
          is_leaf: boolean
          /** 자신과 대분류가 모두 켜져 있음 */
          is_usable: boolean
          is_active: boolean
          is_default: boolean
          section_order: number
          group_order: number
          item_order: number
        }
        ComputedFields: never
        Relationships: []
      }
      v_monthly_savings: {
        Row: {
          user_id: string
          month: MonthString
          income: number
          transfers: number
          loan_principal: number
          saved: number
          savings_rate: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_account_balances: {
        Row: {
          account_id: string
          user_id: string
          kind: AccountKind
          institution: string
          name: string
          nickname: string | null
          brokerage_type: BrokerageType | null
          is_emergency: boolean
          is_active: boolean
          matures_on: DateString | null
          krw_balance: number
          krw_as_of: DateString | null
          usd_balance: number
          usd_avg_fx: number | null
          usd_value_krw: number
          total_krw: number
        }
        ComputedFields: never
        Relationships: []
      }
      v_holdings: {
        Row: {
          holding_id: string
          user_id: string
          account_id: string
          market: Market
          symbol: string
          name: string
          asset_type: AssetType
          asset_class: AssetClass
          currency: Currency
          is_active: boolean
          quantity: number
          avg_price: number
          avg_fx: number
          realized_krw: number
          price: number | null
          price_source: PriceSource
          price_date: DateString | null
          fx: number
          cost_krw: number
          value_krw: number
          price_gain_krw: number
          fx_gain_krw: number
        }
        ComputedFields: never
        Relationships: []
      }
      v_job_status: {
        Row: {
          user_id: string
          job: JobName
          last_ok_at: string | null
          last_status: JobState
          last_detail: Json
          is_late: boolean
        }
        ComputedFields: never
        Relationships: []
      }
      v_loans: {
        Row: {
          loan_id: string
          user_id: string
          kind: LoanKind
          lender: string
          name: string
          principal: number
          interest_rate: number
          repay_method: RepayMethod
          monthly_amount: number
          payment_day: number | null
          matures_on: DateString | null
          fixed_until: DateString | null
          balance: number
          paid_principal: number
          paid_interest: number
          last_paid_on: DateString | null
          paid_count: number
        }
        ComputedFields: never
        Relationships: []
      }
      v_monthly_cashflow: {
        Row: {
          user_id: string
          month: MonthString
          income: number
          living: number
          interest: number
          loan_principal: number
          installment_principal: number
          saved: number
          savings_rate: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_monthly_categories: {
        Row: {
          user_id: string
          month: MonthString
          kind: TransactionKind
          category_id: string
          category: string
          tx_count: number
          amount: number
          section: CategorySection
          group_id: string
          group_name: string
          /** '식비 · 배달', 대분류만 있으면 '월급' */
          label: string
        }
        ComputedFields: never
        Relationships: []
      }
      v_net_worth: {
        Row: {
          user_id: string
          cash: number
          emergency: number
          investment: number
          investment_cost: number
          investment_profit: number
          real_estate: number
          total_assets: number
          total_debt: number
          net_worth: number
        }
        ComputedFields: never
        Relationships: []
      }
      v_properties: {
        Row: {
          property_id: string
          user_id: string
          name: string
          address: string | null
          area_label: string | null
          is_active: boolean
          price: number | null
          priced_on: DateString | null
          source: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      year_report: {
        Args: { p_year: number }
        /** 분류 × 월. row_key 는 분류 id 이거나 loan_principal(대출 원금) · loan_interest(대출 이자) · installment(카드 할부) */
        Returns: { row_key: string; category_id: string | null; section: CategorySection; group_key: string; group_name: string; name: string; section_order: number; group_order: number; item_order: number; month: MonthString; amount: number; tx_count: number }[]
      }
      year_rows: {
        Args: { p_user: string; p_year: number }
        Returns: { row_key: string; category_id: string | null; section: CategorySection; group_key: string; group_name: string; name: string; section_order: number; group_order: number; item_order: number; month: MonthString; amount: number; tx_count: number }[]
      }
      tag_report: {
        Args: { p_from: DateString; p_to: DateString }
        Returns: { review_tag_id: string; month: MonthString; kind: TransactionKind; category_id: string | null; label: string; amount: number; tx_count: number }[]
      }
      net_worth_trend: {
        Args: { p_months?: number }
        Returns: { month: MonthString; total_assets: number; total_debt: number; net_worth: number; basis: TrendBasis }[]
      }
      month_change: {
        Args: Record<PropertyKey, never>
        Returns: {
          month: MonthString
          prev_month: MonthString | null
          prev_basis: TrendBasis | null
          prev_net_worth: number | null
          net_worth: number
          change: number | null
          income: number
          spending: number
          interest: number
          flow: number
          investment_change: number | null
          real_estate_change: number | null
          other: number | null
          saved_transfers: number
          invested: number
          principal: number
          kept: number
        }[]
      }
      add_subcategory: { Args: { p_parent: string; p_name: string }; Returns: string }
      merge_category: { Args: { p_from: string; p_into: string }; Returns: number }
      reorder_categories: { Args: { p_ids: string[] }; Returns: undefined }
      set_default_category: { Args: { p_id: string }; Returns: undefined }
      merge_payment_method: { Args: { p_from: string; p_into: string }; Returns: number }
      reorder_payment_methods: { Args: { p_ids: string[] }; Returns: undefined }
      merge_review_tag: { Args: { p_from: string; p_into: string }; Returns: number }
      reorder_review_tags: { Args: { p_ids: string[] }; Returns: undefined }
      goal_progress: {
        Args: Record<PropertyKey, never>
        Returns: { goal_id: string; name: string; target_amount: number; saved: number; start_on: DateString; end_on: DateString }[]
      }
      alert_key_info: { Args: Record<PropertyKey, never>; Returns: { created_at: string; last_used_at: string | null }[] }
      budget_usage: {
        Args: { p_month?: MonthString }
        Returns: {
          budget_id: string
          scope: BudgetScope
          label: string
          monthly_amount: number
          used: number
          remaining: number
        }[]
      }
      cash_position: {
        Args: { p_account: string; p_currency: Currency }
        Returns: { balance: number; avg_fx: number | null; as_of: DateString | null }[]
      }
      holding_position: {
        Args: { p_holding: string }
        Returns: { quantity: number; avg_price: number; avg_fx: number; realized_krw: number }[]
      }
      latest_usd_krw: { Args: Record<PropertyKey, never>; Returns: number | null }
      rotate_alert_key: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

/* ── 짧은 이름 ─────────────────────────────────────────── */

type PublicSchema = Database['public']
/** 테이블 한 행:  Tables<'transactions'> */
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row']
/** 테이블 입력값 */
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert']
/** 테이블 수정값 */
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update']
/** View 한 행:  Views<'v_net_worth'> */
export type Views<T extends keyof PublicSchema['Views']> = PublicSchema['Views'][T]['Row']
/** 함수 결과 */
export type FunctionReturns<T extends keyof PublicSchema['Functions']> = PublicSchema['Functions'][T]['Returns']
