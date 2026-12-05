export type PlanType = 'monthly' | 'yearly' | 'lifetime'
export type SubscriptionStatus = 'active' | 'expired' | 'trial' | 'pending_approval'
export type OrderStatus = 'pending' | 'processing' | 'ready' | 'partial' | 'delivered'
export type ServiceType = 'traditional' | 'modern' | 'embroidery' | 'alterations' | 'home_decor'
export type PaymentMethod = 'cash_direct' | 'cash_plus' | 'wafacash' | 'bank_transfer'
export type PaymentStatus = 'pending' | 'approved' | 'rejected'
export type WorkshopStage =
  | 'received'
  | 'cutting'
  | 'embroidery'
  | 'sfifa'
  | 'fitting'
  | 'finishing'
  | 'ready'
  | 'delivered'

export interface TailoringMeasurements {
  quarter_chest?: string
  quarter_waist?: string
  quarter_hips?: string
  length?: string
  shoulders?: string
  sleeves?: string
  armhole?: string
  neck_hood?: string
  slit_hem?: string
  fabric_note?: string
}

export interface Database {
  public: {
    Tables: {
      shops: {
        Row: {
          id: string
          name: string
          phone: string | null
          address: string | null
          theme_color: string
          created_at: string
          owner_id: string
          logo_url?: string | null
          paper_size?: '58mm' | '80mm'
          footer_text?: string | null
          show_logo?: boolean
          show_phone?: boolean
        }
        Insert: {
          id?: string
          name: string
          phone?: string | null
          address?: string | null
          theme_color?: string
          created_at?: string
          owner_id: string
          logo_url?: string | null
          paper_size?: '58mm' | '80mm'
          footer_text?: string | null
          show_logo?: boolean
          show_phone?: boolean
        }
        Update: Partial<Database['public']['Tables']['shops']['Insert']>
      }
      subscriptions: {
        Row: {
          id: string
          shop_id: string
          plan_type: PlanType | null
          status: SubscriptionStatus
          start_date: string | null
          end_date: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          shop_id: string
          plan_type?: PlanType | null
          status?: SubscriptionStatus
          start_date?: string | null
          end_date?: string | null
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['subscriptions']['Insert']>
      }
      payment_requests: {
        Row: {
          id: string
          shop_id: string
          plan_type: PlanType
          payment_method: PaymentMethod
          receipt_image_url: string | null
          status: PaymentStatus
          created_at: string
          approved_at: string | null
          admin_note: string | null
        }
        Insert: {
          id?: string
          shop_id: string
          plan_type: PlanType
          payment_method: PaymentMethod
          receipt_image_url?: string | null
          status?: PaymentStatus
          created_at?: string
          approved_at?: string | null
          admin_note?: string | null
        }
        Update: Partial<Database['public']['Tables']['payment_requests']['Insert']>
      }
      customer_measurements: {
        Row: {
          id: string
          shop_id: string
          customer_name: string
          customer_phone: string | null
          profile_label: string
          quarter_chest: string | null
          quarter_waist: string | null
          quarter_hips: string | null
          length: string | null
          shoulders: string | null
          sleeves: string | null
          armhole: string | null
          neck_hood: string | null
          slit_hem: string | null
          fabric_note: string | null
          updated_at: string
          created_at: string
        }
        Insert: {
          id?: string
          shop_id: string
          customer_name: string
          customer_phone?: string | null
          profile_label?: string
          quarter_chest?: string | null
          quarter_waist?: string | null
          quarter_hips?: string | null
          length?: string | null
          shoulders?: string | null
          sleeves?: string | null
          armhole?: string | null
          neck_hood?: string | null
          slit_hem?: string | null
          fabric_note?: string | null
          updated_at?: string
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['customer_measurements']['Insert']>
      }
      services: {
        Row: {
          id: string
          shop_id: string
          name: string
          service_type: ServiceType
          price: number
          created_at: string
        }
        Insert: {
          id?: string
          shop_id: string
          name: string
          service_type: ServiceType
          price: number
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['services']['Insert']>
      }
      orders: {
        Row: {
          id: string
          shop_id: string
          customer_name: string
          customer_phone: string | null
          total_amount: number
          amount_paid: number
          remaining_amount: number
          status: OrderStatus
          created_at: string
          fitting_date: string | null
          delivery_date: string | null
          measurements?: TailoringMeasurements | null
          notes?: string | null
        }
        Insert: {
          id?: string
          shop_id: string
          customer_name: string
          customer_phone?: string | null
          total_amount?: number
          amount_paid?: number
          status?: OrderStatus
          created_at?: string
          fitting_date?: string | null
          delivery_date?: string | null
          measurements?: TailoringMeasurements | null
          notes?: string | null
        }
        Update: Partial<Database['public']['Tables']['orders']['Insert']>
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          service_id: string | null
          service_name: string
          service_type?: string
          quantity: number
          price: number
          fabric_source?: 'client' | 'shop'
          workshop_stage?: WorkshopStage
          artisan_name?: string | null
          is_delivered?: boolean
          delivered_at?: string | null
          delivered_to?: string | null
        }
        Insert: {
          id?: string
          order_id: string
          service_id?: string | null
          service_name: string
          service_type?: string
          quantity?: number
          price: number
          fabric_source?: 'client' | 'shop'
          workshop_stage?: WorkshopStage
          artisan_name?: string | null
          is_delivered?: boolean
          delivered_at?: string | null
          delivered_to?: string | null
        }
        Update: Partial<Database['public']['Tables']['order_items']['Insert']>
      }
    }
  }
}