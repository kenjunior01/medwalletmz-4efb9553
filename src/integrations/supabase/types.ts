export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          category: string
          code: string
          created_at: string
          description: string
          icon: string
          id: string
          is_active: boolean | null
          joy_coins_reward: number
          name: string
          requirement_type: string
          requirement_value: number
        }
        ComputedFields: never
        Insert: {
          category: string
          code: string
          created_at?: string
          description: string
          icon: string
          id?: string
          is_active?: boolean | null
          joy_coins_reward?: number
          name: string
          requirement_type: string
          requirement_value: number
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_active?: boolean | null
          joy_coins_reward?: number
          name?: string
          requirement_type?: string
          requirement_value?: number
        }
        Relationships: []
      }
      addresses: {
        Row: {
          address_line: string
          city: string
          created_at: string
          id: string
          is_default: boolean | null
          label: string
          latitude: number | null
          longitude: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_line: string
          city: string
          created_at?: string
          id?: string
          is_default?: boolean | null
          label?: string
          latitude?: number | null
          longitude?: number | null
          user_id: string
        }
        Update: {
          address_line?: string
          city?: string
          created_at?: string
          id?: string
          is_default?: boolean | null
          label?: string
          latitude?: number | null
          longitude?: number | null
          user_id?: string
        }
        Relationships: []
      }
      advertisements: {
        Row: {
          admin_notes: string | null
          category: string
          city: string | null
          contact_phone: string | null
          contact_whatsapp: string | null
          created_at: string
          description: string | null
          expires_at: string | null
          id: string
          image_url: string | null
          neighborhood: string | null
          price_mzn: number | null
          status: string
          title: string
          updated_at: string
          user_id: string
          views: number
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          category?: string
          city?: string | null
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          image_url?: string | null
          neighborhood?: string | null
          price_mzn?: number | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
          views?: number
        }
        Update: {
          admin_notes?: string | null
          category?: string
          city?: string | null
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          image_url?: string | null
          neighborhood?: string | null
          price_mzn?: number | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          views?: number
        }
        Relationships: []
      }
      ai_chat_messages: {
        Row: {
          completion_tokens: number | null
          content: string
          created_at: string
          id: string
          model: string | null
          prompt_tokens: number | null
          reasoning: string | null
          role: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          completion_tokens?: number | null
          content?: string
          created_at?: string
          id?: string
          model?: string | null
          prompt_tokens?: number | null
          reasoning?: string | null
          role: string
          session_id: string
        }
        Update: {
          completion_tokens?: number | null
          content?: string
          created_at?: string
          id?: string
          model?: string | null
          prompt_tokens?: number | null
          reasoning?: string | null
          role?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_chat_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "ai_chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_chat_sessions: {
        Row: {
          created_at: string
          id: string
          language: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          language?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          language?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_conversations: {
        Row: {
          created_at: string
          id: string
          messages: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          messages?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          messages?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_med_embeddings: {
        Row: {
          created_at: string
          description: string | null
          embedding: string | null
          id: string
          image_url: string | null
          med_name: string
          metadata: NonNullable<Json>
          source: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          embedding?: string | null
          id?: string
          image_url?: string | null
          med_name: string
          metadata?: NonNullable<Json>
          source?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          embedding?: string | null
          id?: string
          image_url?: string | null
          med_name?: string
          metadata?: NonNullable<Json>
          source?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ai_vision_logs: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          model: string | null
          prompt: string
          response: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          model?: string | null
          prompt: string
          response?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          model?: string | null
          prompt?: string
          response?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ape_visits: {
        Row: {
          ape_user_id: string | null
          bonus_paid_mzn: number | null
          country_id: string | null
          created_at: string | null
          diagnosis: string | null
          district: string | null
          gps_lat: number | null
          gps_lng: number | null
          id: string
          notes: string | null
          offline_synced: boolean | null
          patient_user_id: string | null
          province: string | null
          rdt_result: string | null
          referral_reason: string | null
          referral_to: string | null
          symptoms: Json | null
          treatment_given: Json | null
          village: string | null
          visit_date: string | null
          visit_type: string | null
        }
        ComputedFields: never
        Insert: {
          ape_user_id?: string | null
          bonus_paid_mzn?: number | null
          country_id?: string | null
          created_at?: string | null
          diagnosis?: string | null
          district?: string | null
          gps_lat?: number | null
          gps_lng?: number | null
          id?: string
          notes?: string | null
          offline_synced?: boolean | null
          patient_user_id?: string | null
          province?: string | null
          rdt_result?: string | null
          referral_reason?: string | null
          referral_to?: string | null
          symptoms?: Json | null
          treatment_given?: Json | null
          village?: string | null
          visit_date?: string | null
          visit_type?: string | null
        }
        Update: {
          ape_user_id?: string | null
          bonus_paid_mzn?: number | null
          country_id?: string | null
          created_at?: string | null
          diagnosis?: string | null
          district?: string | null
          gps_lat?: number | null
          gps_lng?: number | null
          id?: string
          notes?: string | null
          offline_synced?: boolean | null
          patient_user_id?: string | null
          province?: string | null
          rdt_result?: string | null
          referral_reason?: string | null
          referral_to?: string | null
          symptoms?: Json | null
          treatment_given?: Json | null
          village?: string | null
          visit_date?: string | null
          visit_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ape_visits_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          created_at: string
          doctor_id: string
          id: string
          patient_id: string
          reason: string | null
          scheduled_at: string
          status: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          doctor_id: string
          id?: string
          patient_id: string
          reason?: string | null
          scheduled_at: string
          status?: string
          type?: string
          updated_at?: string
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          doctor_id?: string
          id?: string
          patient_id?: string
          reason?: string | null
          scheduled_at?: string
          status?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      art_adherence_logs: {
        Row: {
          adherence_pct: number | null
          art_regimen: string | null
          art_start_date: string | null
          bonus_paid_mzn: number | null
          country_id: string | null
          created_at: string | null
          id: string
          last_cd4_count: number | null
          last_cd4_date: string | null
          last_refill_date: string | null
          last_refill_facility: string | null
          last_viral_load: number | null
          last_viral_load_date: string | null
          last_whatsapp_reminder: string | null
          missed_doses_30d: number | null
          notes: string | null
          patient_user_id: string | null
          province: string | null
          refill_due_date: string | null
          support_group_id: string | null
          updated_at: string | null
          whatsapp_reminders_sent: number | null
        }
        ComputedFields: never
        Insert: {
          adherence_pct?: number | null
          art_regimen?: string | null
          art_start_date?: string | null
          bonus_paid_mzn?: number | null
          country_id?: string | null
          created_at?: string | null
          id?: string
          last_cd4_count?: number | null
          last_cd4_date?: string | null
          last_refill_date?: string | null
          last_refill_facility?: string | null
          last_viral_load?: number | null
          last_viral_load_date?: string | null
          last_whatsapp_reminder?: string | null
          missed_doses_30d?: number | null
          notes?: string | null
          patient_user_id?: string | null
          province?: string | null
          refill_due_date?: string | null
          support_group_id?: string | null
          updated_at?: string | null
          whatsapp_reminders_sent?: number | null
        }
        Update: {
          adherence_pct?: number | null
          art_regimen?: string | null
          art_start_date?: string | null
          bonus_paid_mzn?: number | null
          country_id?: string | null
          created_at?: string | null
          id?: string
          last_cd4_count?: number | null
          last_cd4_date?: string | null
          last_refill_date?: string | null
          last_refill_facility?: string | null
          last_viral_load?: number | null
          last_viral_load_date?: string | null
          last_whatsapp_reminder?: string | null
          missed_doses_30d?: number | null
          notes?: string | null
          patient_user_id?: string | null
          province?: string | null
          refill_due_date?: string | null
          support_group_id?: string | null
          updated_at?: string | null
          whatsapp_reminders_sent?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "art_adherence_logs_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string | null
          id: number
          ip_address: unknown
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          table_name: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string | null
          id?: number
          ip_address?: unknown
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name: string
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string | null
          id?: number
          ip_address?: unknown
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      automated_notifications: {
        Row: {
          body: string
          channel: string
          created_at: string
          id: string
          metadata: Json | null
          phone: string | null
          priority: string | null
          scheduled_for: string | null
          sent_at: string | null
          status: string
          title: string
          user_id: string | null
          vertical: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          channel?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          phone?: string | null
          priority?: string | null
          scheduled_for?: string | null
          sent_at?: string | null
          status?: string
          title: string
          user_id?: string | null
          vertical?: string | null
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          phone?: string | null
          priority?: string | null
          scheduled_for?: string | null
          sent_at?: string | null
          status?: string
          title?: string
          user_id?: string | null
          vertical?: string | null
        }
        Relationships: []
      }
      blood_donation_campaigns: {
        Row: {
          address: string | null
          blood_types_needed: string[] | null
          city: string
          created_at: string
          description: string | null
          ends_at: string
          hospital_id: string | null
          id: string
          image_url: string | null
          is_active: boolean
          latitude: number | null
          longitude: number | null
          organizer_id: string
          starts_at: string
          target_units: number | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          blood_types_needed?: string[] | null
          city: string
          created_at?: string
          description?: string | null
          ends_at: string
          hospital_id?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          organizer_id: string
          starts_at: string
          target_units?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          blood_types_needed?: string[] | null
          city?: string
          created_at?: string
          description?: string | null
          ends_at?: string
          hospital_id?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          organizer_id?: string
          starts_at?: string
          target_units?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      blood_donation_matches: {
        Row: {
          completed_at: string | null
          created_at: string
          distance_km: number | null
          donor_user_id: string
          id: string
          notes: string | null
          request_id: string
          scheduled_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          distance_km?: number | null
          donor_user_id: string
          id?: string
          notes?: string | null
          request_id: string
          scheduled_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          distance_km?: number | null
          donor_user_id?: string
          id?: string
          notes?: string | null
          request_id?: string
          scheduled_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blood_donation_matches_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "blood_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blood_donation_matches_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "blood_requests_public"
            referencedColumns: ["id"]
          },
        ]
      }
      blood_donors: {
        Row: {
          birth_date: string | null
          blood_type: string
          city: string
          created_at: string | null
          full_name: string | null
          health_notes: string | null
          is_active: boolean | null
          is_available: boolean
          last_donation_date: string | null
          latitude: number | null
          longitude: number | null
          neighborhood: string | null
          phone: string | null
          total_donations: number
          updated_at: string
          user_id: string
          verified_at: string | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          blood_type: string
          city: string
          created_at?: string | null
          full_name?: string | null
          health_notes?: string | null
          is_active?: boolean | null
          is_available?: boolean
          last_donation_date?: string | null
          latitude?: number | null
          longitude?: number | null
          neighborhood?: string | null
          phone?: string | null
          total_donations?: number
          updated_at?: string
          user_id: string
          verified_at?: string | null
          weight_kg?: number | null
        }
        Update: {
          birth_date?: string | null
          blood_type?: string
          city?: string
          created_at?: string | null
          full_name?: string | null
          health_notes?: string | null
          is_active?: boolean | null
          is_available?: boolean
          last_donation_date?: string | null
          latitude?: number | null
          longitude?: number | null
          neighborhood?: string | null
          phone?: string | null
          total_donations?: number
          updated_at?: string
          user_id?: string
          verified_at?: string | null
          weight_kg?: number | null
        }
        Relationships: []
      }
      blood_requests: {
        Row: {
          blood_type: string
          city: string
          contact_phone: string
          created_at: string | null
          created_by: string | null
          deadline: string | null
          hospital_id: string | null
          hospital_name_manual: string
          id: string
          latitude: number | null
          longitude: number | null
          notes: string | null
          patient_name: string | null
          reason: string | null
          status: string | null
          units_needed: number
          units_received: number
          updated_at: string
          urgency: string
        }
        ComputedFields: never
        Insert: {
          blood_type: string
          city: string
          contact_phone: string
          created_at?: string | null
          created_by?: string | null
          deadline?: string | null
          hospital_id?: string | null
          hospital_name_manual: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          patient_name?: string | null
          reason?: string | null
          status?: string | null
          units_needed?: number
          units_received?: number
          updated_at?: string
          urgency?: string
        }
        Update: {
          blood_type?: string
          city?: string
          contact_phone?: string
          created_at?: string | null
          created_by?: string | null
          deadline?: string | null
          hospital_id?: string | null
          hospital_name_manual?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          patient_name?: string | null
          reason?: string | null
          status?: string | null
          units_needed?: number
          units_received?: number
          updated_at?: string
          urgency?: string
        }
        Relationships: []
      }
      campaign_links: {
        Row: {
          clicks: number
          conversions: number
          created_at: string
          description: string
          full_url: string
          id: string
          is_active: boolean
          name: string
          province_id: string | null
          province_name: string | null
          role_target: string | null
          short_code: string
          signups: number
          type: string
        }
        ComputedFields: never
        Insert: {
          clicks?: number
          conversions?: number
          created_at?: string
          description?: string
          full_url?: string
          id?: string
          is_active?: boolean
          name: string
          province_id?: string | null
          province_name?: string | null
          role_target?: string | null
          short_code: string
          signups?: number
          type?: string
        }
        Update: {
          clicks?: number
          conversions?: number
          created_at?: string
          description?: string
          full_url?: string
          id?: string
          is_active?: boolean
          name?: string
          province_id?: string | null
          province_name?: string | null
          role_target?: string | null
          short_code?: string
          signups?: number
          type?: string
        }
        Relationships: []
      }
      challenges: {
        Row: {
          category: string
          challenge_type: string
          created_at: string
          description: string
          ends_at: string
          icon: string
          id: string
          is_active: boolean
          joy_coins_reward: number
          starts_at: string
          target_value: number
          title: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          challenge_type?: string
          created_at?: string
          description: string
          ends_at: string
          icon?: string
          id?: string
          is_active?: boolean
          joy_coins_reward?: number
          starts_at?: string
          target_value?: number
          title: string
          xp_reward?: number
        }
        Update: {
          category?: string
          challenge_type?: string
          created_at?: string
          description?: string
          ends_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          joy_coins_reward?: number
          starts_at?: string
          target_value?: number
          title?: string
          xp_reward?: number
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          attachment_name: string | null
          attachment_type: string | null
          attachment_url: string | null
          body: string | null
          created_at: string
          id: string
          kind: string
          metadata: NonNullable<Json>
          sender_id: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_url?: string | null
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          sender_id: string
          thread_id: string
        }
        Update: {
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_url?: string | null
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          sender_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_participants: {
        Row: {
          created_at: string
          id: string
          last_read_at: string
          role: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_read_at?: string
          role?: string
          thread_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_read_at?: string
          role?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_participants_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_threads: {
        Row: {
          context_id: string | null
          context_type: string | null
          created_at: string
          created_by: string
          id: string
          kind: string
          last_message: string | null
          last_message_at: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          context_id?: string | null
          context_type?: string | null
          created_at?: string
          created_by: string
          id?: string
          kind?: string
          last_message?: string | null
          last_message_at?: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          context_id?: string | null
          context_type?: string | null
          created_at?: string
          created_by?: string
          id?: string
          kind?: string
          last_message?: string | null
          last_message_at?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      clinic_doctors: {
        Row: {
          clinic_id: string
          doctor_id: string
          id: string
          joined_at: string
          role: string
        }
        ComputedFields: never
        Insert: {
          clinic_id: string
          doctor_id: string
          id?: string
          joined_at?: string
          role?: string
        }
        Update: {
          clinic_id?: string
          doctor_id?: string
          id?: string
          joined_at?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_doctors_clinic_id_fkey"
            columns: ["clinic_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      clinics: {
        Row: {
          address: string | null
          avg_rating: number | null
          beds_count: number
          city: string
          country_id: string | null
          created_at: string
          description: string | null
          email: string | null
          google_place_id: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_verified: boolean
          latitude: number | null
          license_url: string | null
          logo_url: string | null
          longitude: number | null
          name: string
          owner_id: string
          operating_hours: string
          phone: string | null
          rating: number | null
          reviews_count: number | null
          type: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          avg_rating?: number | null
          beds_count?: number
          city?: string
          country_id?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          google_place_id?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_verified?: boolean
          latitude?: number | null
          license_url?: string | null
          logo_url?: string | null
          longitude?: number | null
          name: string
          owner_id: string
          operating_hours?: string
          phone?: string | null
          rating?: number | null
          reviews_count?: number | null
          type?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          avg_rating?: number | null
          beds_count?: number
          city?: string
          country_id?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          google_place_id?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_verified?: boolean
          latitude?: number | null
          license_url?: string | null
          logo_url?: string | null
          longitude?: number | null
          name?: string
          owner_id?: string
          operating_hours?: string
          phone?: string | null
          rating?: number | null
          reviews_count?: number | null
          type?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clinics_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      consultation_followups: {
        Row: {
          consultation_id: string
          created_at: string
          dismissed_at: string | null
          doctor_id: string
          due_at: string
          id: string
          kind: string
          message: string
          patient_id: string
          rebooked_at: string | null
          rebooked_consultation_id: string | null
        }
        ComputedFields: never
        Insert: {
          consultation_id: string
          created_at?: string
          dismissed_at?: string | null
          doctor_id: string
          due_at?: string
          id?: string
          kind?: string
          message?: string
          patient_id: string
          rebooked_at?: string | null
          rebooked_consultation_id?: string | null
        }
        Update: {
          consultation_id?: string
          created_at?: string
          dismissed_at?: string | null
          doctor_id?: string
          due_at?: string
          id?: string
          kind?: string
          message?: string
          patient_id?: string
          rebooked_at?: string | null
          rebooked_consultation_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consultation_followups_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultation_followups_rebooked_consultation_id_fkey"
            columns: ["rebooked_consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
        ]
      }
      consultation_messages: {
        Row: {
          attachment_name: string | null
          attachment_type: string | null
          attachment_url: string | null
          consultation_id: string
          created_at: string
          id: string
          message: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_url?: string | null
          consultation_id: string
          created_at?: string
          id?: string
          message: string
          sender_id: string
        }
        Update: {
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_url?: string | null
          consultation_id?: string
          created_at?: string
          id?: string
          message?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultation_messages_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
        ]
      }
      consultation_reminders: {
        Row: {
          consultation_id: string
          created_at: string
          doctor_id: string
          id: string
          patient_id: string
          remind_at: string
          scheduled_at: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          consultation_id: string
          created_at?: string
          doctor_id: string
          id?: string
          patient_id: string
          remind_at: string
          scheduled_at: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          consultation_id?: string
          created_at?: string
          doctor_id?: string
          id?: string
          patient_id?: string
          remind_at?: string
          scheduled_at?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultation_reminders_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
        ]
      }
      consultations: {
        Row: {
          completed_at: string | null
          consultation_type: string
          created_at: string
          diagnosis: string | null
          doctor_id: string
          duration_minutes: number
          fee: number
          id: string
          notes: string | null
          paid_at: string | null
          patient_id: string
          payment_method: string
          payment_status: string
          reason: string | null
          scheduled_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          consultation_type?: string
          created_at?: string
          diagnosis?: string | null
          doctor_id: string
          duration_minutes?: number
          fee?: number
          id?: string
          notes?: string | null
          paid_at?: string | null
          patient_id: string
          payment_method?: string
          payment_status?: string
          reason?: string | null
          scheduled_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          consultation_type?: string
          created_at?: string
          diagnosis?: string | null
          doctor_id?: string
          duration_minutes?: number
          fee?: number
          id?: string
          notes?: string | null
          paid_at?: string | null
          patient_id?: string
          payment_method?: string
          payment_status?: string
          reason?: string | null
          scheduled_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      countries: {
        Row: {
          branding_config: NonNullable<Json>
          config: NonNullable<Json>
          created_at: string
          currency_code: string
          currency_symbol: string
          default_locale: string
          flag_url: string | null
          id: string
          is_active: boolean
          name: string
          phone_code: string
          phone_prefix: string | null
          supported_locales: string[]
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branding_config?: NonNullable<Json>
          config?: NonNullable<Json>
          created_at?: string
          currency_code: string
          currency_symbol?: string
          default_locale?: string
          flag_url?: string | null
          id: string
          is_active?: boolean
          name: string
          phone_code?: string
          phone_prefix?: string | null
          supported_locales?: string[]
          timezone?: string
          updated_at?: string
        }
        Update: {
          branding_config?: NonNullable<Json>
          config?: NonNullable<Json>
          created_at?: string
          currency_code?: string
          currency_symbol?: string
          default_locale?: string
          flag_url?: string | null
          id?: string
          is_active?: boolean
          name?: string
          phone_code?: string
          phone_prefix?: string | null
          supported_locales?: string[]
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      country_management: {
        Row: {
          country_id: string
          created_at: string
          id: string
          permissions: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          country_id: string
          created_at?: string
          id?: string
          permissions?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          country_id?: string
          created_at?: string
          id?: string
          permissions?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "country_management_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_batches: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          prefix: string
          total_codes: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          prefix: string
          total_codes?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          prefix?: string
          total_codes?: number
        }
        Relationships: []
      }
      coupons: {
        Row: {
          assigned_to_user: string | null
          batch_id: string | null
          code: string
          created_at: string
          description: string | null
          discount_type: string
          discount_value: number
          event_type: string | null
          expires_at: string | null
          id: string
          influencer_id: string | null
          is_active: boolean | null
          max_uses: number | null
          min_order_value: number | null
          target_roles: Database["public"]["Enums"]["app_role"][] | null
          target_services: string[] | null
          used_count: number | null
        }
        ComputedFields: never
        Insert: {
          assigned_to_user?: string | null
          batch_id?: string | null
          code: string
          created_at?: string
          description?: string | null
          discount_type?: string
          discount_value: number
          event_type?: string | null
          expires_at?: string | null
          id?: string
          influencer_id?: string | null
          is_active?: boolean | null
          max_uses?: number | null
          min_order_value?: number | null
          target_roles?: Database["public"]["Enums"]["app_role"][] | null
          target_services?: string[] | null
          used_count?: number | null
        }
        Update: {
          assigned_to_user?: string | null
          batch_id?: string | null
          code?: string
          created_at?: string
          description?: string | null
          discount_type?: string
          discount_value?: number
          event_type?: string | null
          expires_at?: string | null
          id?: string
          influencer_id?: string | null
          is_active?: boolean | null
          max_uses?: number | null
          min_order_value?: number | null
          target_roles?: Database["public"]["Enums"]["app_role"][] | null
          target_services?: string[] | null
          used_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "coupons_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "coupon_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupons_influencer_id_fkey"
            columns: ["influencer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_highlights: {
        Row: {
          created_at: string
          highlight_date: string
          highlight_type: string
          id: string
          is_active: boolean
          product_id: string | null
          store_id: string | null
          subtitle: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          highlight_date?: string
          highlight_type?: string
          id?: string
          is_active?: boolean
          product_id?: string | null
          store_id?: string | null
          subtitle?: string | null
          title: string
        }
        Update: {
          created_at?: string
          highlight_date?: string
          highlight_type?: string
          id?: string
          is_active?: boolean
          product_id?: string | null
          store_id?: string | null
          subtitle?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_highlights_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_highlights_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_assignments: {
        Row: {
          assigned_at: string
          created_at: string
          delivered_at: string | null
          driver_earnings: number | null
          driver_id: string
          id: string
          order_id: string
          picked_up_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          created_at?: string
          delivered_at?: string | null
          driver_earnings?: number | null
          driver_id: string
          id?: string
          order_id: string
          picked_up_at?: string | null
          status?: string
        }
        Update: {
          assigned_at?: string
          created_at?: string
          delivered_at?: string | null
          driver_earnings?: number | null
          driver_id?: string
          id?: string
          order_id?: string
          picked_up_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_assignments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_availability_slots: {
        Row: {
          consultation_id: string | null
          created_at: string
          doctor_id: string
          ends_at: string
          id: string
          is_booked: boolean
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          consultation_id?: string | null
          created_at?: string
          doctor_id: string
          ends_at: string
          id?: string
          is_booked?: boolean
          starts_at: string
        }
        Update: {
          consultation_id?: string | null
          created_at?: string
          doctor_id?: string
          ends_at?: string
          id?: string
          is_booked?: boolean
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_availability_slots_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          consultation_fee: number
          created_at: string
          education: string
          full_name: string
          id: string
          is_available: boolean
          is_verified: boolean
          languages: string[] | null
          latitude: number | null
          license_number: string
          license_url: string | null
          longitude: number | null
          phone: string | null
          rating: number | null
          specialty_id: string | null
          specialization: string
          total_consultations: number
          updated_at: string
          user_id: string
          years_experience: number | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          consultation_fee?: number
          created_at?: string
          education?: string
          full_name?: string
          id?: string
          is_available?: boolean
          is_verified?: boolean
          languages?: string[] | null
          latitude?: number | null
          license_number: string
          license_url?: string | null
          longitude?: number | null
          phone?: string | null
          rating?: number | null
          specialty_id?: string | null
          specialization?: string
          total_consultations?: number
          updated_at?: string
          user_id: string
          years_experience?: number | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          consultation_fee?: number
          created_at?: string
          education?: string
          full_name?: string
          id?: string
          is_available?: boolean
          is_verified?: boolean
          languages?: string[] | null
          latitude?: number | null
          license_number?: string
          license_url?: string | null
          longitude?: number | null
          phone?: string | null
          rating?: number | null
          specialty_id?: string | null
          specialization?: string
          total_consultations?: number
          updated_at?: string
          user_id?: string
          years_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "doctor_profiles_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: false
            referencedRelation: "medical_specialties"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_reviews: {
        Row: {
          comment: string | null
          consultation_id: string
          created_at: string
          doctor_id: string
          id: string
          patient_id: string
          rating: number
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          consultation_id: string
          created_at?: string
          doctor_id: string
          id?: string
          patient_id: string
          rating: number
        }
        Update: {
          comment?: string | null
          consultation_id?: string
          created_at?: string
          doctor_id?: string
          id?: string
          patient_id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "doctor_reviews_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: true
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_assignments: {
        Row: {
          assigned_at: string
          current_latitude: number | null
          current_longitude: number | null
          delivered_at: string | null
          driver_earnings: number | null
          driver_id: string
          id: string
          order_id: string
          picked_up_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          current_latitude?: number | null
          current_longitude?: number | null
          delivered_at?: string | null
          driver_earnings?: number | null
          driver_id: string
          id?: string
          order_id: string
          picked_up_at?: string | null
          status?: string
        }
        Update: {
          assigned_at?: string
          current_latitude?: number | null
          current_longitude?: number | null
          delivered_at?: string | null
          driver_earnings?: number | null
          driver_id?: string
          id?: string
          order_id?: string
          picked_up_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_assignments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_vehicles: {
        Row: {
          brand: string
          color: string | null
          created_at: string | null
          driver_id: string
          id: string
          inspection_url: string | null
          insurance_url: string | null
          is_primary: boolean | null
          is_verified: boolean | null
          license_carta_url: string | null
          license_plate: string | null
          license_viatura_url: string | null
          model: string
          photo_back: string | null
          photo_front: string | null
          photo_interior: string | null
          photo_side: string | null
          updated_at: string | null
          vehicle_type: string
          verified_at: string | null
          verified_by: string | null
          year: number | null
        }
        ComputedFields: never
        Insert: {
          brand: string
          color?: string | null
          created_at?: string | null
          driver_id: string
          id?: string
          inspection_url?: string | null
          insurance_url?: string | null
          is_primary?: boolean | null
          is_verified?: boolean | null
          license_carta_url?: string | null
          license_plate?: string | null
          license_viatura_url?: string | null
          model: string
          photo_back?: string | null
          photo_front?: string | null
          photo_interior?: string | null
          photo_side?: string | null
          updated_at?: string | null
          vehicle_type: string
          verified_at?: string | null
          verified_by?: string | null
          year?: number | null
        }
        Update: {
          brand?: string
          color?: string | null
          created_at?: string | null
          driver_id?: string
          id?: string
          inspection_url?: string | null
          insurance_url?: string | null
          is_primary?: boolean | null
          is_verified?: boolean | null
          license_carta_url?: string | null
          license_plate?: string | null
          license_viatura_url?: string | null
          model?: string
          photo_back?: string | null
          photo_front?: string | null
          photo_interior?: string | null
          photo_side?: string | null
          updated_at?: string | null
          vehicle_type?: string
          verified_at?: string | null
          verified_by?: string | null
          year?: number | null
        }
        Relationships: []
      }
      edu_quiz_awards: {
        Row: {
          article_id: string
          created_at: string
          id: string
          points: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          id?: string
          points: number
          user_id: string
        }
        Update: {
          article_id?: string
          created_at?: string
          id?: string
          points?: number
          user_id?: string
        }
        Relationships: []
      }
      edu_quiz_results: {
        Row: {
          article_id: string
          best_correct: number
          created_at: string
          points_awarded: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          best_correct?: number
          created_at?: string
          points_awarded?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          article_id?: string
          best_correct?: number
          created_at?: string
          points_awarded?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      essential_medicines: {
        Row: {
          atc_code: string | null
          category: string
          contraindications: string | null
          country_id: string | null
          created_at: string | null
          form: string | null
          generic_name: string | null
          id: string
          indications: string | null
          is_antimalarial: boolean | null
          is_arv: boolean | null
          is_tb: boolean | null
          is_ume: boolean | null
          is_vaccine: boolean | null
          misau_code: string | null
          name: string
          reference_price_mzn: number | null
          schedule: string | null
          side_effects: string | null
          stock_essential: boolean | null
          strength: string | null
          subcategory: string | null
        }
        ComputedFields: never
        Insert: {
          atc_code?: string | null
          category: string
          contraindications?: string | null
          country_id?: string | null
          created_at?: string | null
          form?: string | null
          generic_name?: string | null
          id?: string
          indications?: string | null
          is_antimalarial?: boolean | null
          is_arv?: boolean | null
          is_tb?: boolean | null
          is_ume?: boolean | null
          is_vaccine?: boolean | null
          misau_code?: string | null
          name: string
          reference_price_mzn?: number | null
          schedule?: string | null
          side_effects?: string | null
          stock_essential?: boolean | null
          strength?: string | null
          subcategory?: string | null
        }
        Update: {
          atc_code?: string | null
          category?: string
          contraindications?: string | null
          country_id?: string | null
          created_at?: string | null
          form?: string | null
          generic_name?: string | null
          id?: string
          indications?: string | null
          is_antimalarial?: boolean | null
          is_arv?: boolean | null
          is_tb?: boolean | null
          is_ume?: boolean | null
          is_vaccine?: boolean | null
          misau_code?: string | null
          name?: string
          reference_price_mzn?: number | null
          schedule?: string | null
          side_effects?: string | null
          stock_essential?: boolean | null
          strength?: string | null
          subcategory?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "essential_medicines_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          product_id: string | null
          store_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id?: string | null
          store_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string | null
          store_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      fcm_tokens: {
        Row: {
          created_at: string | null
          device_type: string | null
          id: string
          last_seen_at: string | null
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          device_type?: string | null
          id?: string
          last_seen_at?: string | null
          token: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          device_type?: string | null
          id?: string
          last_seen_at?: string | null
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      google_cloud_integrations: {
        Row: {
          called_at: string | null
          called_by: string | null
          duration_ms: number | null
          endpoint: string | null
          error_message: string | null
          id: string
          request_payload: Json | null
          response_payload: Json | null
          service: string
          status_code: number | null
        }
        ComputedFields: never
        Insert: {
          called_at?: string | null
          called_by?: string | null
          duration_ms?: number | null
          endpoint?: string | null
          error_message?: string | null
          id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          service: string
          status_code?: number | null
        }
        Update: {
          called_at?: string | null
          called_by?: string | null
          duration_ms?: number | null
          endpoint?: string | null
          error_message?: string | null
          id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          service?: string
          status_code?: number | null
        }
        Relationships: []
      }
      health_deliveries: {
        Row: {
          accepted_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          country_code: string
          created_at: string
          currency: string
          customer_name: string
          customer_phone: string
          customer_user_id: string | null
          delivered_at: string | null
          delivery_fee: number
          dropoff_address: string | null
          dropoff_location: Json | null
          dropoff_name: string | null
          dropoff_phone: string | null
          estimated_distance_km: number | null
          estimated_duration_min: number | null
          id: string
          package_description: string | null
          package_type: string
          picked_up_at: string | null
          pickup_address: string | null
          pickup_location: Json | null
          pickup_name: string
          pickup_type: string
          platform_fee: number
          rated_at: string | null
          rating: number | null
          rating_comment: string | null
          requires_cold_chain: boolean
          requires_signature: boolean
          rider_earnings: number
          rider_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          country_code?: string
          created_at?: string
          currency?: string
          customer_name: string
          customer_phone: string
          customer_user_id?: string | null
          delivered_at?: string | null
          delivery_fee?: number
          dropoff_address?: string | null
          dropoff_location?: Json | null
          dropoff_name?: string | null
          dropoff_phone?: string | null
          estimated_distance_km?: number | null
          estimated_duration_min?: number | null
          id?: string
          package_description?: string | null
          package_type?: string
          picked_up_at?: string | null
          pickup_address?: string | null
          pickup_location?: Json | null
          pickup_name: string
          pickup_type?: string
          platform_fee?: number
          rated_at?: string | null
          rating?: number | null
          rating_comment?: string | null
          requires_cold_chain?: boolean
          requires_signature?: boolean
          rider_earnings?: number
          rider_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          country_code?: string
          created_at?: string
          currency?: string
          customer_name?: string
          customer_phone?: string
          customer_user_id?: string | null
          delivered_at?: string | null
          delivery_fee?: number
          dropoff_address?: string | null
          dropoff_location?: Json | null
          dropoff_name?: string | null
          dropoff_phone?: string | null
          estimated_distance_km?: number | null
          estimated_duration_min?: number | null
          id?: string
          package_description?: string | null
          package_type?: string
          picked_up_at?: string | null
          pickup_address?: string | null
          pickup_location?: Json | null
          pickup_name?: string
          pickup_type?: string
          platform_fee?: number
          rated_at?: string | null
          rating?: number | null
          rating_comment?: string | null
          requires_cold_chain?: boolean
          requires_signature?: boolean
          rider_earnings?: number
          rider_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_deliveries_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "health_riders"
            referencedColumns: ["id"]
          },
        ]
      }
      health_facilities: {
        Row: {
          address: Json | null
          branding_color: string | null
          contact: Json | null
          country_id: string | null
          created_at: string | null
          id: string
          name: string | null
          rating: number | null
          services: string[] | null
          status: string | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          address?: Json | null
          branding_color?: string | null
          contact?: Json | null
          country_id?: string | null
          created_at?: string | null
          id?: string
          name?: string | null
          rating?: number | null
          services?: string[] | null
          status?: string | null
          type?: string | null
        }
        Update: {
          address?: Json | null
          branding_color?: string | null
          contact?: Json | null
          country_id?: string | null
          created_at?: string | null
          id?: string
          name?: string | null
          rating?: number | null
          services?: string[] | null
          status?: string | null
          type?: string | null
        }
        Relationships: []
      }
      health_journal: {
        Row: {
          ai_insight: string | null
          ai_insight_generated_at: string | null
          created_at: string
          energy: number | null
          entry_date: string
          gratitude: string | null
          id: string
          location: string | null
          mood: number | null
          notes: string | null
          pain_level: number | null
          sleep_hours: number | null
          sleep_quality: number | null
          symptoms: string[] | null
          updated_at: string
          user_id: string
          weather: string | null
        }
        ComputedFields: never
        Insert: {
          ai_insight?: string | null
          ai_insight_generated_at?: string | null
          created_at?: string
          energy?: number | null
          entry_date?: string
          gratitude?: string | null
          id?: string
          location?: string | null
          mood?: number | null
          notes?: string | null
          pain_level?: number | null
          sleep_hours?: number | null
          sleep_quality?: number | null
          symptoms?: string[] | null
          updated_at?: string
          user_id: string
          weather?: string | null
        }
        Update: {
          ai_insight?: string | null
          ai_insight_generated_at?: string | null
          created_at?: string
          energy?: number | null
          entry_date?: string
          gratitude?: string | null
          id?: string
          location?: string | null
          mood?: number | null
          notes?: string | null
          pain_level?: number | null
          sleep_hours?: number | null
          sleep_quality?: number | null
          symptoms?: string[] | null
          updated_at?: string
          user_id?: string
          weather?: string | null
        }
        Relationships: []
      }
      health_referral_rewards: {
        Row: {
          active: boolean
          coupon_code: string | null
          created_at: string
          id: string
          joy_coins_referred: number
          joy_coins_referrer: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          coupon_code?: string | null
          created_at?: string
          id?: string
          joy_coins_referred?: number
          joy_coins_referrer?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          coupon_code?: string | null
          created_at?: string
          id?: string
          joy_coins_referred?: number
          joy_coins_referrer?: number
          updated_at?: string
        }
        Relationships: []
      }
      health_rider_deliveries: {
        Row: {
          created_at: string
          id: string
          rider_earnings: number
          rider_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          rider_earnings?: number
          rider_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          rider_earnings?: number
          rider_id?: string
          status?: string
        }
        Relationships: []
      }
      health_riders: {
        Row: {
          accepts_cold_chain: boolean
          available_zones: string[]
          bank_account: Json | null
          country_code: string
          created_at: string
          current_location: Json | null
          full_name: string
          id: string
          id_document_url: string | null
          is_online: boolean
          is_verified: boolean
          languages: string[]
          last_online_at: string | null
          license_url: string | null
          max_delivery_distance_km: number
          mobile_money_number: string | null
          national_id: string | null
          onboarding_progress: number
          onboarding_step: string
          phone: string
          rating: number
          rejection_reason: string | null
          total_deliveries: number
          total_distance_km: number
          total_earnings_mzn: number
          updated_at: string
          user_id: string
          vehicle_color: string | null
          vehicle_document_url: string | null
          vehicle_plate: string | null
          vehicle_type: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          accepts_cold_chain?: boolean
          available_zones?: string[]
          bank_account?: Json | null
          country_code?: string
          created_at?: string
          current_location?: Json | null
          full_name: string
          id?: string
          id_document_url?: string | null
          is_online?: boolean
          is_verified?: boolean
          languages?: string[]
          last_online_at?: string | null
          license_url?: string | null
          max_delivery_distance_km?: number
          mobile_money_number?: string | null
          national_id?: string | null
          onboarding_progress?: number
          onboarding_step?: string
          phone: string
          rating?: number
          rejection_reason?: string | null
          total_deliveries?: number
          total_distance_km?: number
          total_earnings_mzn?: number
          updated_at?: string
          user_id: string
          vehicle_color?: string | null
          vehicle_document_url?: string | null
          vehicle_plate?: string | null
          vehicle_type?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          accepts_cold_chain?: boolean
          available_zones?: string[]
          bank_account?: Json | null
          country_code?: string
          created_at?: string
          current_location?: Json | null
          full_name?: string
          id?: string
          id_document_url?: string | null
          is_online?: boolean
          is_verified?: boolean
          languages?: string[]
          last_online_at?: string | null
          license_url?: string | null
          max_delivery_distance_km?: number
          mobile_money_number?: string | null
          national_id?: string | null
          onboarding_progress?: number
          onboarding_step?: string
          phone?: string
          rating?: number
          rejection_reason?: string | null
          total_deliveries?: number
          total_distance_km?: number
          total_earnings_mzn?: number
          updated_at?: string
          user_id?: string
          vehicle_color?: string | null
          vehicle_document_url?: string | null
          vehicle_plate?: string | null
          vehicle_type?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      health_vouchers: {
        Row: {
          amount: number
          category: string
          code: string
          created_at: string
          expires_at: string | null
          id: string
          message: string | null
          recipient_phone: string | null
          recipient_user_id: string | null
          redeemed_at: string | null
          redeemed_by: string | null
          sender_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          code: string
          created_at?: string
          expires_at?: string | null
          id?: string
          message?: string | null
          recipient_phone?: string | null
          recipient_user_id?: string | null
          redeemed_at?: string | null
          redeemed_by?: string | null
          sender_id: string
          status?: string
        }
        Update: {
          amount?: number
          category?: string
          code?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          message?: string | null
          recipient_phone?: string | null
          recipient_user_id?: string | null
          redeemed_at?: string | null
          redeemed_by?: string | null
          sender_id?: string
          status?: string
        }
        Relationships: []
      }
      health_worker_bookings: {
        Row: {
          address: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          completed_at: string | null
          confirmed_at: string | null
          country_code: string
          created_at: string
          currency: string
          customer_name: string
          customer_phone: string
          customer_user_id: string | null
          duration_minutes: number
          fee: number
          id: string
          linked_consultation_id: string | null
          linked_prescription_id: string | null
          location: Json | null
          notes_for_worker: string | null
          payment_status: string
          platform_fee: number
          rated_at: string | null
          rating: number | null
          rating_comment: string | null
          reason: string | null
          scheduled_at: string
          service_type: string
          started_at: string | null
          status: string
          symptoms: string[]
          updated_at: string
          worker_earnings: number
          worker_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          completed_at?: string | null
          confirmed_at?: string | null
          country_code?: string
          created_at?: string
          currency?: string
          customer_name: string
          customer_phone: string
          customer_user_id?: string | null
          duration_minutes?: number
          fee?: number
          id?: string
          linked_consultation_id?: string | null
          linked_prescription_id?: string | null
          location?: Json | null
          notes_for_worker?: string | null
          payment_status?: string
          platform_fee?: number
          rated_at?: string | null
          rating?: number | null
          rating_comment?: string | null
          reason?: string | null
          scheduled_at: string
          service_type?: string
          started_at?: string | null
          status?: string
          symptoms?: string[]
          updated_at?: string
          worker_earnings?: number
          worker_id: string
        }
        Update: {
          address?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          completed_at?: string | null
          confirmed_at?: string | null
          country_code?: string
          created_at?: string
          currency?: string
          customer_name?: string
          customer_phone?: string
          customer_user_id?: string | null
          duration_minutes?: number
          fee?: number
          id?: string
          linked_consultation_id?: string | null
          linked_prescription_id?: string | null
          location?: Json | null
          notes_for_worker?: string | null
          payment_status?: string
          platform_fee?: number
          rated_at?: string | null
          rating?: number | null
          rating_comment?: string | null
          reason?: string | null
          scheduled_at?: string
          service_type?: string
          started_at?: string | null
          status?: string
          symptoms?: string[]
          updated_at?: string
          worker_earnings?: number
          worker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_worker_bookings_worker_id_fkey"
            columns: ["worker_id"]
            isOneToOne: false
            referencedRelation: "health_worker_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      health_worker_profiles: {
        Row: {
          availability_hours: NonNullable<Json>
          base_address: string | null
          base_location: Json | null
          bio: string | null
          certificates: NonNullable<Json>
          conditions_treated: string[]
          consultation_fee: number
          country_code: string
          created_at: string
          currency: string
          full_name: string
          home_visit_fee: number
          home_visits_enabled: boolean
          id: string
          id_document_url: string | null
          is_available: boolean
          is_verified: boolean
          languages: string[]
          license_number: string | null
          license_url: string | null
          onboarding_progress: number
          onboarding_step: string
          profession: string
          profile_photo_url: string | null
          rating: number
          rejection_reason: string | null
          response_time_avg_min: number | null
          service_radius_km: number
          service_zones: string[]
          specialization: string | null
          telehealth_enabled: boolean
          telehealth_fee: number
          total_bookings: number
          total_earnings: number
          updated_at: string
          user_id: string
          verification_notes: string | null
          verified_at: string | null
          verified_by: string | null
          years_of_experience: number | null
        }
        ComputedFields: never
        Insert: {
          availability_hours?: NonNullable<Json>
          base_address?: string | null
          base_location?: Json | null
          bio?: string | null
          certificates?: NonNullable<Json>
          conditions_treated?: string[]
          consultation_fee?: number
          country_code?: string
          created_at?: string
          currency?: string
          full_name: string
          home_visit_fee?: number
          home_visits_enabled?: boolean
          id?: string
          id_document_url?: string | null
          is_available?: boolean
          is_verified?: boolean
          languages?: string[]
          license_number?: string | null
          license_url?: string | null
          onboarding_progress?: number
          onboarding_step?: string
          profession?: string
          profile_photo_url?: string | null
          rating?: number
          rejection_reason?: string | null
          response_time_avg_min?: number | null
          service_radius_km?: number
          service_zones?: string[]
          specialization?: string | null
          telehealth_enabled?: boolean
          telehealth_fee?: number
          total_bookings?: number
          total_earnings?: number
          updated_at?: string
          user_id: string
          verification_notes?: string | null
          verified_at?: string | null
          verified_by?: string | null
          years_of_experience?: number | null
        }
        Update: {
          availability_hours?: NonNullable<Json>
          base_address?: string | null
          base_location?: Json | null
          bio?: string | null
          certificates?: NonNullable<Json>
          conditions_treated?: string[]
          consultation_fee?: number
          country_code?: string
          created_at?: string
          currency?: string
          full_name?: string
          home_visit_fee?: number
          home_visits_enabled?: boolean
          id?: string
          id_document_url?: string | null
          is_available?: boolean
          is_verified?: boolean
          languages?: string[]
          license_number?: string | null
          license_url?: string | null
          onboarding_progress?: number
          onboarding_step?: string
          profession?: string
          profile_photo_url?: string | null
          rating?: number
          rejection_reason?: string | null
          response_time_avg_min?: number | null
          service_radius_km?: number
          service_zones?: string[]
          specialization?: string | null
          telehealth_enabled?: boolean
          telehealth_fee?: number
          total_bookings?: number
          total_earnings?: number
          updated_at?: string
          user_id?: string
          verification_notes?: string | null
          verified_at?: string | null
          verified_by?: string | null
          years_of_experience?: number | null
        }
        Relationships: []
      }
      hospitals: {
        Row: {
          address: string | null
          avg_rating: number | null
          beds_count: number | null
          city: string
          created_at: string
          departments: string[] | null
          description: string | null
          email: string | null
          emergency_24h: boolean
          has_blood_bank: boolean | null
          has_icu: boolean | null
          has_maternity: boolean | null
          has_pediatrics: boolean | null
          id: string
          insurance_accepted: string[] | null
          is_active: boolean
          is_verified: boolean
          latitude: number | null
          legacy_clinic_id: string | null
          logo_url: string | null
          longitude: number | null
          name: string
          neighborhood: string | null
          owner_id: string | null
          phone: string | null
          rating: number | null
          reviews_count: number | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          avg_rating?: number | null
          beds_count?: number | null
          city: string
          created_at?: string
          departments?: string[] | null
          description?: string | null
          email?: string | null
          emergency_24h?: boolean
          has_blood_bank?: boolean | null
          has_icu?: boolean | null
          has_maternity?: boolean | null
          has_pediatrics?: boolean | null
          id?: string
          insurance_accepted?: string[] | null
          is_active?: boolean
          is_verified?: boolean
          latitude?: number | null
          legacy_clinic_id?: string | null
          logo_url?: string | null
          longitude?: number | null
          name: string
          neighborhood?: string | null
          owner_id?: string | null
          phone?: string | null
          rating?: number | null
          reviews_count?: number | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          avg_rating?: number | null
          beds_count?: number | null
          city?: string
          created_at?: string
          departments?: string[] | null
          description?: string | null
          email?: string | null
          emergency_24h?: boolean
          has_blood_bank?: boolean | null
          has_icu?: boolean | null
          has_maternity?: boolean | null
          has_pediatrics?: boolean | null
          id?: string
          insurance_accepted?: string[] | null
          is_active?: boolean
          is_verified?: boolean
          latitude?: number | null
          legacy_clinic_id?: string | null
          logo_url?: string | null
          longitude?: number | null
          name?: string
          neighborhood?: string | null
          owner_id?: string | null
          phone?: string | null
          rating?: number | null
          reviews_count?: number | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      influencer_picks: {
        Row: {
          created_at: string
          featured_text: string | null
          id: string
          influencer_id: string
          product_id: string | null
          store_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          featured_text?: string | null
          id?: string
          influencer_id: string
          product_id?: string | null
          store_id?: string | null
        }
        Update: {
          created_at?: string
          featured_text?: string | null
          id?: string
          influencer_id?: string
          product_id?: string | null
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "influencer_picks_influencer_id_fkey"
            columns: ["influencer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "influencer_picks_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "influencer_picks_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_reviews: {
        Row: {
          comment: string | null
          consultation_id: string | null
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          order_id: string | null
          rating: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          consultation_id?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          order_id?: string | null
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          comment?: string | null
          consultation_id?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          order_id?: string | null
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      insurance_companies: {
        Row: {
          address: string | null
          cities: string[] | null
          city: string | null
          cover_url: string | null
          created_at: string
          description: string | null
          email: string | null
          id: string
          is_active: boolean
          is_verified: boolean
          logo_url: string | null
          name: string
          owner_id: string
          phone: string | null
          rating: number | null
          slug: string | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          cities?: string[] | null
          city?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          is_verified?: boolean
          logo_url?: string | null
          name: string
          owner_id: string
          phone?: string | null
          rating?: number | null
          slug?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          cities?: string[] | null
          city?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          is_verified?: boolean
          logo_url?: string | null
          name?: string
          owner_id?: string
          phone?: string | null
          rating?: number | null
          slug?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      insurance_plans: {
        Row: {
          company_id: string
          coverage_percent: number
          covered_services: string[] | null
          created_at: string
          description: string | null
          features: Json | null
          id: string
          is_active: boolean
          max_coverage_mzn: number | null
          monthly_price_mzn: number
          name: string
          updated_at: string
          yearly_price_mzn: number | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          coverage_percent?: number
          covered_services?: string[] | null
          created_at?: string
          description?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean
          max_coverage_mzn?: number | null
          monthly_price_mzn?: number
          name: string
          updated_at?: string
          yearly_price_mzn?: number | null
        }
        Update: {
          company_id?: string
          coverage_percent?: number
          covered_services?: string[] | null
          created_at?: string
          description?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean
          max_coverage_mzn?: number | null
          monthly_price_mzn?: number
          name?: string
          updated_at?: string
          yearly_price_mzn?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "insurance_plans_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "insurance_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      joy_coin_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          reference_id: string | null
          transaction_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          transaction_type?: string
          user_id?: string
        }
        Relationships: []
      }
      joy_events: {
        Row: {
          category: string
          created_at: string
          description: string
          event_date: string | null
          event_time: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          is_secret: boolean | null
          joy_coins_reward: number | null
          latitude: number | null
          location: string
          longitude: number | null
          title: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description: string
          event_date?: string | null
          event_time?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_secret?: boolean | null
          joy_coins_reward?: number | null
          latitude?: number | null
          location: string
          longitude?: number | null
          title: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          event_date?: string | null
          event_time?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_secret?: boolean | null
          joy_coins_reward?: number | null
          latitude?: number | null
          location?: string
          longitude?: number | null
          title?: string
        }
        Relationships: []
      }
      lab_exam_orders: {
        Row: {
          collection_address: string | null
          collection_city: string | null
          created_at: string
          home_collection: boolean
          id: string
          items: NonNullable<Json>
          lab_id: string
          notes: string | null
          patient_name: string
          patient_phone: string | null
          result_uploaded_at: string | null
          result_url: string | null
          scheduled_at: string | null
          status: string
          total_mzn: number
          updated_at: string
          user_id: string
          wallet_tx_id: string | null
        }
        ComputedFields: never
        Insert: {
          collection_address?: string | null
          collection_city?: string | null
          created_at?: string
          home_collection?: boolean
          id?: string
          items?: NonNullable<Json>
          lab_id: string
          notes?: string | null
          patient_name: string
          patient_phone?: string | null
          result_uploaded_at?: string | null
          result_url?: string | null
          scheduled_at?: string | null
          status?: string
          total_mzn?: number
          updated_at?: string
          user_id: string
          wallet_tx_id?: string | null
        }
        Update: {
          collection_address?: string | null
          collection_city?: string | null
          created_at?: string
          home_collection?: boolean
          id?: string
          items?: NonNullable<Json>
          lab_id?: string
          notes?: string | null
          patient_name?: string
          patient_phone?: string | null
          result_uploaded_at?: string | null
          result_url?: string | null
          scheduled_at?: string | null
          status?: string
          total_mzn?: number
          updated_at?: string
          user_id?: string
          wallet_tx_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_exam_orders_lab_id_fkey"
            columns: ["lab_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_exams: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          lab_id: string
          name: string
          prep_instructions: string | null
          price_mzn: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          lab_id: string
          name: string
          prep_instructions?: string | null
          price_mzn?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          lab_id?: string
          name?: string
          prep_instructions?: string | null
          price_mzn?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_exams_lab_id_fkey"
            columns: ["lab_id"]
            isOneToOne: false
            referencedRelation: "clinics"
            referencedColumns: ["id"]
          },
        ]
      }
      laboratories: {
        Row: {
          address: string | null
          avg_rating: number | null
          city: string
          country_id: string | null
          created_at: string
          description: string | null
          email: string | null
          exam_categories: string[] | null
          home_collection: boolean | null
          id: string
          insurance_accepted: string[] | null
          is_active: boolean
          is_verified: boolean
          latitude: number | null
          legacy_clinic_id: string | null
          logo_url: string | null
          longitude: number | null
          name: string
          neighborhood: string | null
          opening_hours: Json | null
          owner_id: string | null
          phone: string | null
          rating: number | null
          result_delivery_hours: number | null
          reviews_count: number | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          avg_rating?: number | null
          city: string
          country_id?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          exam_categories?: string[] | null
          home_collection?: boolean | null
          id?: string
          insurance_accepted?: string[] | null
          is_active?: boolean
          is_verified?: boolean
          latitude?: number | null
          legacy_clinic_id?: string | null
          logo_url?: string | null
          longitude?: number | null
          name: string
          neighborhood?: string | null
          opening_hours?: Json | null
          owner_id?: string | null
          phone?: string | null
          rating?: number | null
          result_delivery_hours?: number | null
          reviews_count?: number | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          avg_rating?: number | null
          city?: string
          country_id?: string | null
          created_at?: string
          description?: string | null
          email?: string | null
          exam_categories?: string[] | null
          home_collection?: boolean | null
          id?: string
          insurance_accepted?: string[] | null
          is_active?: boolean
          is_verified?: boolean
          latitude?: number | null
          legacy_clinic_id?: string | null
          logo_url?: string | null
          longitude?: number | null
          name?: string
          neighborhood?: string | null
          opening_hours?: Json | null
          owner_id?: string | null
          phone?: string | null
          rating?: number | null
          result_delivery_hours?: number | null
          reviews_count?: number | null
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "laboratories_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      malaria_cases: {
        Row: {
          age_years: number | null
          air_quality_index: number | null
          ape_user_id: string | null
          case_date: string
          country_id: string | null
          created_at: string | null
          district: string | null
          gps_lat: number | null
          gps_lng: number | null
          id: string
          outbreak_zone: boolean | null
          outcome: string | null
          patient_user_id: string | null
          pregnant: boolean | null
          province: string | null
          rdt_result: string | null
          referral_to: string | null
          reported_to_pnm: boolean | null
          severity: string | null
          sex: string | null
          species: string | null
          treatment_completed: boolean | null
          treatment_given: string | null
          treatment_start: string | null
          village: string | null
        }
        ComputedFields: never
        Insert: {
          age_years?: number | null
          air_quality_index?: number | null
          ape_user_id?: string | null
          case_date?: string
          country_id?: string | null
          created_at?: string | null
          district?: string | null
          gps_lat?: number | null
          gps_lng?: number | null
          id?: string
          outbreak_zone?: boolean | null
          outcome?: string | null
          patient_user_id?: string | null
          pregnant?: boolean | null
          province?: string | null
          rdt_result?: string | null
          referral_to?: string | null
          reported_to_pnm?: boolean | null
          severity?: string | null
          sex?: string | null
          species?: string | null
          treatment_completed?: boolean | null
          treatment_given?: string | null
          treatment_start?: string | null
          village?: string | null
        }
        Update: {
          age_years?: number | null
          air_quality_index?: number | null
          ape_user_id?: string | null
          case_date?: string
          country_id?: string | null
          created_at?: string | null
          district?: string | null
          gps_lat?: number | null
          gps_lng?: number | null
          id?: string
          outbreak_zone?: boolean | null
          outcome?: string | null
          patient_user_id?: string | null
          pregnant?: boolean | null
          province?: string | null
          rdt_result?: string | null
          referral_to?: string | null
          reported_to_pnm?: boolean | null
          severity?: string | null
          sex?: string | null
          species?: string | null
          treatment_completed?: boolean | null
          treatment_given?: string | null
          treatment_start?: string | null
          village?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "malaria_cases_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      manager_application_messages: {
        Row: {
          application_id: string
          body: string
          created_at: string
          id: string
          is_staff: boolean
          sender_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          body: string
          created_at?: string
          id?: string
          is_staff?: boolean
          sender_id: string
          updated_at?: string
        }
        Update: {
          application_id?: string
          body?: string
          created_at?: string
          id?: string
          is_staff?: boolean
          sender_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "manager_application_messages_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "manager_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      manager_applications: {
        Row: {
          answers: NonNullable<Json>
          country_id: string | null
          created_at: string
          current_occupation: string | null
          cv_url: string | null
          email: string | null
          experience_years: number
          full_name: string
          has_transport: boolean
          id: string
          languages: string[]
          linkedin: string | null
          max_score: number
          motivation: string | null
          phase_scores: NonNullable<Json>
          phone: string | null
          province: string | null
          quiz_score: number
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          simulation: NonNullable<Json>
          status: string
          target_region: string | null
          updated_at: string
          user_id: string
          weekly_hours: number
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          country_id?: string | null
          created_at?: string
          current_occupation?: string | null
          cv_url?: string | null
          email?: string | null
          experience_years?: number
          full_name: string
          has_transport?: boolean
          id?: string
          languages?: string[]
          linkedin?: string | null
          max_score?: number
          motivation?: string | null
          phase_scores?: NonNullable<Json>
          phone?: string | null
          province?: string | null
          quiz_score?: number
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          simulation?: NonNullable<Json>
          status?: string
          target_region?: string | null
          updated_at?: string
          user_id: string
          weekly_hours?: number
        }
        Update: {
          answers?: NonNullable<Json>
          country_id?: string | null
          created_at?: string
          current_occupation?: string | null
          cv_url?: string | null
          email?: string | null
          experience_years?: number
          full_name?: string
          has_transport?: boolean
          id?: string
          languages?: string[]
          linkedin?: string | null
          max_score?: number
          motivation?: string | null
          phase_scores?: NonNullable<Json>
          phone?: string | null
          province?: string | null
          quiz_score?: number
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          simulation?: NonNullable<Json>
          status?: string
          target_region?: string | null
          updated_at?: string
          user_id?: string
          weekly_hours?: number
        }
        Relationships: []
      }
      maternal_profiles: {
        Row: {
          anc_visits_done: number | null
          anc_visits_due: Json | null
          blood_type: string | null
          country_id: string | null
          created_at: string | null
          district: string | null
          edd_date: string | null
          gravida: number | null
          id: string
          last_bp_diastolic: number | null
          last_bp_systolic: number | null
          last_sos_at: string | null
          last_weight_kg: number | null
          lmp_date: string | null
          notes: string | null
          para: number | null
          partner_name: string | null
          partner_phone: string | null
          patient_user_id: string | null
          preferred_facility: string | null
          province: string | null
          risk_level: string | null
          sos_active: boolean | null
          sos_route_to_facility: Json | null
          updated_at: string | null
          whatsapp_reminders_active: boolean | null
        }
        ComputedFields: never
        Insert: {
          anc_visits_done?: number | null
          anc_visits_due?: Json | null
          blood_type?: string | null
          country_id?: string | null
          created_at?: string | null
          district?: string | null
          edd_date?: string | null
          gravida?: number | null
          id?: string
          last_bp_diastolic?: number | null
          last_bp_systolic?: number | null
          last_sos_at?: string | null
          last_weight_kg?: number | null
          lmp_date?: string | null
          notes?: string | null
          para?: number | null
          partner_name?: string | null
          partner_phone?: string | null
          patient_user_id?: string | null
          preferred_facility?: string | null
          province?: string | null
          risk_level?: string | null
          sos_active?: boolean | null
          sos_route_to_facility?: Json | null
          updated_at?: string | null
          whatsapp_reminders_active?: boolean | null
        }
        Update: {
          anc_visits_done?: number | null
          anc_visits_due?: Json | null
          blood_type?: string | null
          country_id?: string | null
          created_at?: string | null
          district?: string | null
          edd_date?: string | null
          gravida?: number | null
          id?: string
          last_bp_diastolic?: number | null
          last_bp_systolic?: number | null
          last_sos_at?: string | null
          last_weight_kg?: number | null
          lmp_date?: string | null
          notes?: string | null
          para?: number | null
          partner_name?: string | null
          partner_phone?: string | null
          patient_user_id?: string | null
          preferred_facility?: string | null
          province?: string | null
          risk_level?: string | null
          sos_active?: boolean | null
          sos_route_to_facility?: Json | null
          updated_at?: string | null
          whatsapp_reminders_active?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "maternal_profiles_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_clinics: {
        Row: {
          address: string | null
          city: string
          consultation_price_avg: number | null
          created_at: string
          description: string | null
          email: string | null
          has_pediatrics: boolean | null
          id: string
          insurance_accepted: string[] | null
          is_active: boolean
          is_verified: boolean
          latitude: number | null
          legacy_clinic_id: string | null
          logo_url: string | null
          longitude: number | null
          name: string
          neighborhood: string | null
          opening_hours: Json | null
          owner_id: string | null
          phone: string | null
          rating: number | null
          specialties: string[] | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city: string
          consultation_price_avg?: number | null
          created_at?: string
          description?: string | null
          email?: string | null
          has_pediatrics?: boolean | null
          id?: string
          insurance_accepted?: string[] | null
          is_active?: boolean
          is_verified?: boolean
          latitude?: number | null
          legacy_clinic_id?: string | null
          logo_url?: string | null
          longitude?: number | null
          name: string
          neighborhood?: string | null
          opening_hours?: Json | null
          owner_id?: string | null
          phone?: string | null
          rating?: number | null
          specialties?: string[] | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          city?: string
          consultation_price_avg?: number | null
          created_at?: string
          description?: string | null
          email?: string | null
          has_pediatrics?: boolean | null
          id?: string
          insurance_accepted?: string[] | null
          is_active?: boolean
          is_verified?: boolean
          latitude?: number | null
          legacy_clinic_id?: string | null
          logo_url?: string | null
          longitude?: number | null
          name?: string
          neighborhood?: string | null
          opening_hours?: Json | null
          owner_id?: string | null
          phone?: string | null
          rating?: number | null
          specialties?: string[] | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      medical_record_shares: {
        Row: {
          consultation_id: string | null
          doctor_id: string
          id: string
          patient_id: string
          record_id: string
          revoked_at: string | null
          shared_at: string
        }
        ComputedFields: never
        Insert: {
          consultation_id?: string | null
          doctor_id: string
          id?: string
          patient_id: string
          record_id: string
          revoked_at?: string | null
          shared_at?: string
        }
        Update: {
          consultation_id?: string | null
          doctor_id?: string
          id?: string
          patient_id?: string
          record_id?: string
          revoked_at?: string | null
          shared_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "medical_record_shares_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_record_shares_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "medical_records"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_records: {
        Row: {
          created_at: string
          description: string | null
          file_mime: string | null
          file_url: string | null
          id: string
          issued_at: string | null
          issued_by: string | null
          patient_id: string
          record_type: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          file_mime?: string | null
          file_url?: string | null
          id?: string
          issued_at?: string | null
          issued_by?: string | null
          patient_id: string
          record_type?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          file_mime?: string | null
          file_url?: string | null
          id?: string
          issued_at?: string | null
          issued_by?: string | null
          patient_id?: string
          record_type?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      medical_specialties: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      micro_insurance_products: {
        Row: {
          active: boolean | null
          code: string | null
          country_id: string | null
          coverage_amount: number | null
          coverage_currency: string | null
          created_at: string | null
          description: string | null
          id: string
          name: string
          payout_auto: boolean | null
          payout_trigger_hours: number | null
          premium_amount: number | null
          premium_currency: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          code?: string | null
          country_id?: string | null
          coverage_amount?: number | null
          coverage_currency?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          payout_auto?: boolean | null
          payout_trigger_hours?: number | null
          premium_amount?: number | null
          premium_currency?: string | null
        }
        Update: {
          active?: boolean | null
          code?: string | null
          country_id?: string | null
          coverage_amount?: number | null
          coverage_currency?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          payout_auto?: boolean | null
          payout_trigger_hours?: number | null
          premium_amount?: number | null
          premium_currency?: string | null
        }
        Relationships: []
      }
      mpesa_manual_payments: {
        Row: {
          amount_mzn: number
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string | null
          description: string | null
          destination_number: string
          id: string
          metadata: Json | null
          mpesa_transaction_id: string | null
          payer_name: string | null
          payer_phone: string | null
          proof_url: string | null
          reference: string
          rejection_reason: string | null
          status: string
          updated_at: string | null
          user_id: string | null
          wallet_tx_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_mzn: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          description?: string | null
          destination_number?: string
          id?: string
          metadata?: Json | null
          mpesa_transaction_id?: string | null
          payer_name?: string | null
          payer_phone?: string | null
          proof_url?: string | null
          reference: string
          rejection_reason?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string | null
          wallet_tx_id?: string | null
        }
        Update: {
          amount_mzn?: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          description?: string | null
          destination_number?: string
          id?: string
          metadata?: Json | null
          mpesa_transaction_id?: string | null
          payer_name?: string | null
          payer_phone?: string | null
          proof_url?: string | null
          reference?: string
          rejection_reason?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string | null
          wallet_tx_id?: string | null
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          delivery_assignment_id: string | null
          id: string
          order_id: string
          product_id: string
          quantity: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_assignment_id?: string | null
          id?: string
          order_id: string
          product_id: string
          quantity?: number
          unit_price: number
        }
        Update: {
          created_at?: string
          delivery_assignment_id?: string | null
          id?: string
          order_id?: string
          product_id?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_delivery_assignment_fkey"
            columns: ["delivery_assignment_id"]
            isOneToOne: false
            referencedRelation: "delivery_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          country_id: string | null
          created_at: string
          delivery_address: string | null
          delivery_fee: number
          id: string
          is_priority: boolean
          notes: string | null
          prescription_id: string | null
          priority_level: number
          requires_cold_chain: boolean
          status: string
          store_id: string
          subtotal: number
          total: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          country_id?: string | null
          created_at?: string
          delivery_address?: string | null
          delivery_fee?: number
          id?: string
          is_priority?: boolean
          notes?: string | null
          prescription_id?: string | null
          priority_level?: number
          requires_cold_chain?: boolean
          status?: string
          store_id: string
          subtotal: number
          total: number
          updated_at?: string
          user_id: string
        }
        Update: {
          country_id?: string | null
          created_at?: string
          delivery_address?: string | null
          delivery_fee?: number
          id?: string
          is_priority?: boolean
          notes?: string | null
          prescription_id?: string | null
          priority_level?: number
          requires_cold_chain?: boolean
          status?: string
          store_id?: string
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_profiles: {
        Row: {
          allergies: string[] | null
          blood_type: string | null
          chronic_conditions: string[] | null
          created_at: string
          current_medications: string[] | null
          date_of_birth: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          gender: string | null
          health_onboarding_completed_at: string | null
          id: string
          medical_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allergies?: string[] | null
          blood_type?: string | null
          chronic_conditions?: string[] | null
          created_at?: string
          current_medications?: string[] | null
          date_of_birth?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          gender?: string | null
          health_onboarding_completed_at?: string | null
          id?: string
          medical_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          allergies?: string[] | null
          blood_type?: string | null
          chronic_conditions?: string[] | null
          created_at?: string
          current_medications?: string[] | null
          date_of_birth?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          gender?: string | null
          health_onboarding_completed_at?: string | null
          id?: string
          medical_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_receipts: {
        Row: {
          amount_paid: number
          commission_amount: number
          commission_rate: number
          created_at: string
          currency: string
          discount_amount: number
          gross_amount: number
          id: string
          metadata: NonNullable<Json>
          net_payout: number
          payee_id: string | null
          payer_id: string
          payment_method: string
          receipt_number: string
          reference_id: string | null
          service_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          commission_amount?: number
          commission_rate?: number
          created_at?: string
          currency?: string
          discount_amount?: number
          gross_amount?: number
          id?: string
          metadata?: NonNullable<Json>
          net_payout?: number
          payee_id?: string | null
          payer_id: string
          payment_method?: string
          receipt_number: string
          reference_id?: string | null
          service_type?: string
          updated_at?: string
        }
        Update: {
          amount_paid?: number
          commission_amount?: number
          commission_rate?: number
          created_at?: string
          currency?: string
          discount_amount?: number
          gross_amount?: number
          id?: string
          metadata?: NonNullable<Json>
          net_payout?: number
          payee_id?: string | null
          payer_id?: string
          payment_method?: string
          receipt_number?: string
          reference_id?: string | null
          service_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          order_id: string
          phone_number: string | null
          status: string
          transaction_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method: string
          order_id: string
          phone_number?: string | null
          status?: string
          transaction_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          order_id?: string
          phone_number?: string | null
          status?: string
          transaction_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      pharmacies: {
        Row: {
          address: string | null
          avg_rating: number | null
          city: string
          created_at: string
          delivery_fee: number | null
          description: string | null
          email: string | null
          has_delivery: boolean | null
          id: string
          image_url: string | null
          insurance_accepted: string[] | null
          is_24h: boolean | null
          is_active: boolean
          is_verified: boolean
          latitude: number | null
          legacy_store_id: string | null
          logo_url: string | null
          longitude: number | null
          name: string
          neighborhood: string | null
          opening_hours: Json | null
          owner_id: string | null
          phone: string | null
          rating: number | null
          reviews_count: number | null
          sells_prescription_only: boolean | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          avg_rating?: number | null
          city: string
          created_at?: string
          delivery_fee?: number | null
          description?: string | null
          email?: string | null
          has_delivery?: boolean | null
          id?: string
          image_url?: string | null
          insurance_accepted?: string[] | null
          is_24h?: boolean | null
          is_active?: boolean
          is_verified?: boolean
          latitude?: number | null
          legacy_store_id?: string | null
          logo_url?: string | null
          longitude?: number | null
          name: string
          neighborhood?: string | null
          opening_hours?: Json | null
          owner_id?: string | null
          phone?: string | null
          rating?: number | null
          reviews_count?: number | null
          sells_prescription_only?: boolean | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          avg_rating?: number | null
          city?: string
          created_at?: string
          delivery_fee?: number | null
          description?: string | null
          email?: string | null
          has_delivery?: boolean | null
          id?: string
          image_url?: string | null
          insurance_accepted?: string[] | null
          is_24h?: boolean | null
          is_active?: boolean
          is_verified?: boolean
          latitude?: number | null
          legacy_store_id?: string | null
          logo_url?: string | null
          longitude?: number | null
          name?: string
          neighborhood?: string | null
          opening_hours?: Json | null
          owner_id?: string | null
          phone?: string | null
          rating?: number | null
          reviews_count?: number | null
          sells_prescription_only?: boolean | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      place_distance_cache: {
        Row: {
          dest_id: string
          dest_kind: string
          distance_meters: number | null
          duration_seconds: number | null
          expires_at: string
          fetched_at: string
          id: string
          origin_lat: number
          origin_lng: number
          polyline: string | null
        }
        ComputedFields: never
        Insert: {
          dest_id: string
          dest_kind: string
          distance_meters?: number | null
          duration_seconds?: number | null
          expires_at?: string
          fetched_at?: string
          id?: string
          origin_lat: number
          origin_lng: number
          polyline?: string | null
        }
        Update: {
          dest_id?: string
          dest_kind?: string
          distance_meters?: number | null
          duration_seconds?: number | null
          expires_at?: string
          fetched_at?: string
          id?: string
          origin_lat?: number
          origin_lng?: number
          polyline?: string | null
        }
        Relationships: []
      }
      place_proposal_audit_logs: {
        Row: {
          action: string
          changed_by: string | null
          changes: NonNullable<Json>
          created_at: string
          id: string
          proposal_id: string
          snapshot_after: Json | null
          snapshot_before: Json | null
        }
        ComputedFields: never
        Insert: {
          action?: string
          changed_by?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          id?: string
          proposal_id: string
          snapshot_after?: Json | null
          snapshot_before?: Json | null
        }
        Update: {
          action?: string
          changed_by?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          id?: string
          proposal_id?: string
          snapshot_after?: Json | null
          snapshot_before?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "place_proposal_audit_logs_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "place_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      place_proposal_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      place_proposals: {
        Row: {
          address: string | null
          city: string
          country_id: string
          created_at: string
          description: string | null
          entity_type: string
          external_id: string | null
          id: string
          image_url: string | null
          latitude: number | null
          longitude: number | null
          name: string
          neighborhood: string | null
          phone: string | null
          proposed_by: string | null
          publish_target: string | null
          published_id: string | null
          raw_payload: Json | null
          reference_point: string | null
          reports_count: number | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reward_joy_coins: number | null
          reward_mzn: number | null
          reward_paid: boolean | null
          search_meta: Json | null
          source: string
          status: string
          updated_at: string
          views_count: number | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city: string
          country_id?: string
          created_at?: string
          description?: string | null
          entity_type: string
          external_id?: string | null
          id?: string
          image_url?: string | null
          latitude?: number | null
          longitude?: number | null
          name: string
          neighborhood?: string | null
          phone?: string | null
          proposed_by?: string | null
          publish_target?: string | null
          published_id?: string | null
          raw_payload?: Json | null
          reference_point?: string | null
          reports_count?: number | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reward_joy_coins?: number | null
          reward_mzn?: number | null
          reward_paid?: boolean | null
          search_meta?: Json | null
          source?: string
          status?: string
          updated_at?: string
          views_count?: number | null
          website?: string | null
        }
        Update: {
          address?: string | null
          city?: string
          country_id?: string
          created_at?: string
          description?: string | null
          entity_type?: string
          external_id?: string | null
          id?: string
          image_url?: string | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          neighborhood?: string | null
          phone?: string | null
          proposed_by?: string | null
          publish_target?: string | null
          published_id?: string | null
          raw_payload?: Json | null
          reference_point?: string | null
          reports_count?: number | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reward_joy_coins?: number | null
          reward_mzn?: number | null
          reward_paid?: boolean | null
          search_meta?: Json | null
          source?: string
          status?: string
          updated_at?: string
          views_count?: number | null
          website?: string | null
        }
        Relationships: []
      }
      platform_payment_accounts: {
        Row: {
          account_name: string
          account_number: string
          created_at: string
          country_id: string | null
          id: string
          instructions: string | null
          is_active: boolean
          method: string
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_number: string
          created_at?: string
          country_id?: string | null
          id?: string
          instructions?: string | null
          is_active?: boolean
          method: string
        }
        Update: {
          account_name?: string
          account_number?: string
          created_at?: string
          country_id?: string | null
          id?: string
          instructions?: string | null
          is_active?: boolean
          method?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      prescription_items: {
        Row: {
          created_at: string
          dosage: string | null
          duration: string | null
          frequency: string | null
          id: string
          instructions: string | null
          medication_name: string
          prescription_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dosage?: string | null
          duration?: string | null
          frequency?: string | null
          id?: string
          instructions?: string | null
          medication_name: string
          prescription_id: string
        }
        Update: {
          created_at?: string
          dosage?: string | null
          duration?: string | null
          frequency?: string | null
          id?: string
          instructions?: string | null
          medication_name?: string
          prescription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescription_items_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriptions: {
        Row: {
          chosen_pharmacy_id: string | null
          consultation_id: string | null
          created_at: string
          doctor_id: string
          expires_at: string | null
          id: string
          notes: string | null
          patient_id: string
          pharmacy_confirmed_at: string | null
          pharmacy_store_id: string | null
          requires_cold_chain: boolean
          signature_hash: string | null
          status: string
          suggested_pharmacy_id: string | null
          verification_code: string | null
        }
        ComputedFields: never
        Insert: {
          chosen_pharmacy_id?: string | null
          consultation_id?: string | null
          created_at?: string
          doctor_id: string
          expires_at?: string | null
          id?: string
          notes?: string | null
          patient_id: string
          pharmacy_confirmed_at?: string | null
          pharmacy_store_id?: string | null
          requires_cold_chain?: boolean
          signature_hash?: string | null
          status?: string
          suggested_pharmacy_id?: string | null
          verification_code?: string | null
        }
        Update: {
          chosen_pharmacy_id?: string | null
          consultation_id?: string | null
          created_at?: string
          doctor_id?: string
          expires_at?: string | null
          id?: string
          notes?: string | null
          patient_id?: string
          pharmacy_confirmed_at?: string | null
          pharmacy_store_id?: string | null
          requires_cold_chain?: boolean
          signature_hash?: string | null
          status?: string
          suggested_pharmacy_id?: string | null
          verification_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_chosen_pharmacy_id_fkey"
            columns: ["chosen_pharmacy_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_suggested_pharmacy_id_fkey"
            columns: ["suggested_pharmacy_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      product_embeddings: {
        Row: {
          embedded_at: string
          embedding: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          embedded_at?: string
          embedding: string
          product_id: string
        }
        Update: {
          embedded_at?: string
          embedding?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_embeddings_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean | null
          name: string
          price: number
          store_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean | null
          name: string
          price: number
          store_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean | null
          name?: string
          price?: number
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          city: string | null
          country_id: string | null
          created_at: string
          default_city: string | null
          driver_selfie_url: string | null
          email: string | null
          email_prefs: NonNullable<Json>
          emola_number: string | null
          full_name: string | null
          health_certified: boolean
          id: string
          is_active: boolean | null
          is_available: boolean | null
          is_verified_driver: boolean
          last_login: string | null
          license_carta_url: string | null
          license_plate: string | null
          license_viatura_url: string | null
          mkesh_number: string | null
          mpesa_number: string | null
          onboarding_completed: boolean
          phone: string | null
          province_id: string | null
          referral_code: string | null
          referred_by: string | null
          total_earnings_mzn: number | null
          updated_at: string
          user_id: string
          user_type: string | null
          vehicle_brand: string | null
          vehicle_color: string | null
          vehicle_model: string | null
          vehicle_photo_urls: string[] | null
          vehicle_type: string | null
          vehicle_year: number | null
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          city?: string | null
          country_id?: string | null
          created_at?: string
          default_city?: string | null
          driver_selfie_url?: string | null
          email?: string | null
          email_prefs?: NonNullable<Json>
          emola_number?: string | null
          full_name?: string | null
          health_certified?: boolean
          id?: string
          is_active?: boolean | null
          is_available?: boolean | null
          is_verified_driver?: boolean
          last_login?: string | null
          license_carta_url?: string | null
          license_plate?: string | null
          license_viatura_url?: string | null
          mkesh_number?: string | null
          mpesa_number?: string | null
          onboarding_completed?: boolean
          phone?: string | null
          province_id?: string | null
          referral_code?: string | null
          referred_by?: string | null
          total_earnings_mzn?: number | null
          updated_at?: string
          user_id: string
          user_type?: string | null
          vehicle_brand?: string | null
          vehicle_color?: string | null
          vehicle_model?: string | null
          vehicle_photo_urls?: string[] | null
          vehicle_type?: string | null
          vehicle_year?: number | null
          verified_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          city?: string | null
          country_id?: string | null
          created_at?: string
          default_city?: string | null
          driver_selfie_url?: string | null
          email?: string | null
          email_prefs?: NonNullable<Json>
          emola_number?: string | null
          full_name?: string | null
          health_certified?: boolean
          id?: string
          is_active?: boolean | null
          is_available?: boolean | null
          is_verified_driver?: boolean
          last_login?: string | null
          license_carta_url?: string | null
          license_plate?: string | null
          license_viatura_url?: string | null
          mkesh_number?: string | null
          mpesa_number?: string | null
          onboarding_completed?: boolean
          phone?: string | null
          province_id?: string | null
          referral_code?: string | null
          referred_by?: string | null
          total_earnings_mzn?: number | null
          updated_at?: string
          user_id?: string
          user_type?: string | null
          vehicle_brand?: string | null
          vehicle_color?: string | null
          vehicle_model?: string | null
          vehicle_photo_urls?: string[] | null
          vehicle_type?: string | null
          vehicle_year?: number | null
          verified_at?: string | null
        }
        Relationships: []
      }
      province_content: {
        Row: {
          created_at: string
          description: string
          id: string
          is_active: boolean
          priority: string
          province: string
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          priority?: string
          province: string
          title: string
          type?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          priority?: string
          province?: string
          title?: string
          type?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          action: string
          blocked: boolean
          count: number
          created_at: string | null
          id: number
          key_hash: string
          window_end: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          action: string
          blocked?: boolean
          count?: number
          created_at?: string | null
          id?: number
          key_hash: string
          window_end?: string
          window_start?: string
        }
        Update: {
          action?: string
          blocked?: boolean
          count?: number
          created_at?: string | null
          id?: number
          key_hash?: string
          window_end?: string
          window_start?: string
        }
        Relationships: []
      }
      referral_free_rewards: {
        Row: {
          created_at: string
          free_until: string
          id: string
          milestone_index: number
          months_granted: number
          referrals_required: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          free_until: string
          id?: string
          milestone_index: number
          months_granted?: number
          referrals_required?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          free_until?: string
          id?: string
          milestone_index?: number
          months_granted?: number
          referrals_required?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      regional_content: {
        Row: {
          accent_color: string | null
          audience_tags: string[] | null
          clicks_count: number | null
          content_body: Json | null
          content_type: string
          country_code: string
          created_at: string
          created_by: string | null
          cta_label: string | null
          cta_url: string | null
          description: string | null
          ends_at: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          is_pinned: boolean | null
          language: string | null
          starts_at: string | null
          title: string
          updated_at: string
          views_count: number | null
        }
        ComputedFields: never
        Insert: {
          accent_color?: string | null
          audience_tags?: string[] | null
          clicks_count?: number | null
          content_body?: Json | null
          content_type: string
          country_code: string
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          cta_url?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_pinned?: boolean | null
          language?: string | null
          starts_at?: string | null
          title: string
          updated_at?: string
          views_count?: number | null
        }
        Update: {
          accent_color?: string | null
          audience_tags?: string[] | null
          clicks_count?: number | null
          content_body?: Json | null
          content_type?: string
          country_code?: string
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          cta_url?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_pinned?: boolean | null
          language?: string | null
          starts_at?: string | null
          title?: string
          updated_at?: string
          views_count?: number | null
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          order_id: string | null
          rating: number
          store_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          rating: number
          store_id?: string | null
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          rating?: number
          store_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      savings_goals: {
        Row: {
          category: string
          completed_at: string | null
          created_at: string
          id: string
          name: string
          saved_amount: number
          status: string
          target_amount: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          name: string
          saved_amount?: number
          status?: string
          target_amount: number
          user_id: string
        }
        Update: {
          category?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          name?: string
          saved_amount?: number
          status?: string
          target_amount?: number
          user_id?: string
        }
        Relationships: []
      }
      savings_transactions: {
        Row: {
          amount: number
          created_at: string
          goal_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          goal_id: string
          id?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          goal_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_transactions_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "savings_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      scan_embeddings: {
        Row: {
          embedded_at: string
          embedding: string
          scan_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          embedded_at?: string
          embedding: string
          scan_id: string
          user_id: string
        }
        Update: {
          embedded_at?: string
          embedding?: string
          scan_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scan_embeddings_scan_id_fkey"
            columns: ["scan_id"]
            isOneToOne: true
            referencedRelation: "vision_scans"
            referencedColumns: ["id"]
          },
        ]
      }
      service_commissions: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          percentage: number
          role: Database["public"]["Enums"]["app_role"]
          service_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          percentage: number
          role: Database["public"]["Enums"]["app_role"]
          service_type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          percentage?: number
          role?: Database["public"]["Enums"]["app_role"]
          service_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      stores: {
        Row: {
          address: string | null
          avg_rating: number | null
          city: string
          country_id: string | null
          created_at: string
          delivery_enabled: boolean
          delivery_fee: number | null
          delivery_radius_km: number | null
          delivery_time: string | null
          description: string | null
          google_place_id: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          latitude: number | null
          longitude: number | null
          name: string
          operating_hours: string
          owner_id: string | null
          phone: string | null
          rating: number | null
          reviews_count: number | null
          type: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          avg_rating?: number | null
          city: string
          country_id?: string | null
          created_at?: string
          delivery_enabled?: boolean
          delivery_fee?: number | null
          delivery_radius_km?: number | null
          delivery_time?: string | null
          description?: string | null
          google_place_id?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name: string
          operating_hours?: string
          owner_id?: string | null
          phone?: string | null
          rating?: number | null
          reviews_count?: number | null
          type: string
        }
        Update: {
          address?: string | null
          avg_rating?: number | null
          city?: string
          country_id?: string | null
          created_at?: string
          delivery_enabled?: boolean
          delivery_fee?: number | null
          delivery_radius_km?: number | null
          delivery_time?: string | null
          description?: string | null
          google_place_id?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          operating_hours?: string
          owner_id?: string | null
          phone?: string | null
          rating?: number | null
          reviews_count?: number | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "stores_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_log: {
        Row: {
          activity_date: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_date: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          activity_date?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          badge: string | null
          billing_period: string
          created_at: string
          description: string | null
          features: NonNullable<Json>
          id: string
          is_active: boolean
          name: string
          price_mzn: number
          period_months: number
          slug: string
          sort_order: number
          target_audience: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          billing_period?: string
          created_at?: string
          description?: string | null
          features?: NonNullable<Json>
          id?: string
          is_active?: boolean
          name: string
          price_mzn?: number
          period_months?: number
          slug: string
          sort_order?: number
          target_audience: string
          updated_at?: string
        }
        Update: {
          badge?: string | null
          billing_period?: string
          created_at?: string
          description?: string | null
          features?: NonNullable<Json>
          id?: string
          is_active?: boolean
          name?: string
          price_mzn?: number
          period_months?: number
          slug?: string
          sort_order?: number
          target_audience?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          admin_notes: string | null
          amount_paid: number | null
          created_at: string
          expires_at: string | null
          id: string
          payment_method: string | null
          payment_phone: string | null
          payment_proof_url: string | null
          payment_reference: string | null
          plan_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          started_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          amount_paid?: number | null
          created_at?: string
          expires_at?: string | null
          id?: string
          payment_method?: string | null
          payment_phone?: string | null
          payment_proof_url?: string | null
          payment_reference?: string | null
          plan_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          amount_paid?: number | null
          created_at?: string
          expires_at?: string | null
          id?: string
          payment_method?: string | null
          payment_phone?: string | null
          payment_proof_url?: string | null
          payment_reference?: string | null
          plan_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      uk_paypal_webhook_events: {
        Row: {
          event_id: string
          event_type: string
          received_at: string
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          event_type: string
          received_at?: string
          subscription_id: string
        }
        Update: {
          event_id?: string
          event_type?: string
          received_at?: string
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "uk_paypal_webhook_events_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "uk_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      uk_subscription_plans: {
        Row: {
          badge: string | null
          billing_period: string
          created_at: string
          description: string
          features: Json
          is_active: boolean
          name: string
          price_gbp: number
          slug: string
          sort_order: number
          trial_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          billing_period?: string
          created_at?: string
          description: string
          features?: Json
          is_active?: boolean
          name: string
          price_gbp: number
          slug: string
          sort_order?: number
          trial_days?: number
          updated_at?: string
        }
        Update: {
          badge?: string | null
          billing_period?: string
          created_at?: string
          description?: string
          features?: Json
          is_active?: boolean
          name?: string
          price_gbp?: number
          slug?: string
          sort_order?: number
          trial_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      uk_subscriptions: {
        Row: {
          cancelled_at: string | null
          created_at: string
          has_trial: boolean
          id: string
          next_billing_at: string | null
          paypal_plan_id: string | null
          paypal_subscription_id: string | null
          plan_slug: string
          status: string
          trial_ends_at: string | null
          trial_started_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          has_trial?: boolean
          id?: string
          next_billing_at?: string | null
          paypal_plan_id?: string | null
          paypal_subscription_id?: string | null
          plan_slug: string
          status?: string
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          has_trial?: boolean
          id?: string
          next_billing_at?: string | null
          paypal_plan_id?: string | null
          paypal_subscription_id?: string | null
          plan_slug?: string
          status?: string
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "uk_subscriptions_plan_slug_fkey"
            columns: ["plan_slug"]
            isOneToOne: false
            referencedRelation: "uk_subscription_plans"
            referencedColumns: ["slug"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      tb_dot_records: {
        Row: {
          abandonment_risk: string | null
          adherence_pct: number | null
          bonus_paid_mzn: number | null
          country_id: string | null
          created_at: string | null
          daily_meds: Json | null
          district: string | null
          end_date: string | null
          id: string
          last_taken_at: string | null
          last_video_observation: string | null
          missed_doses: number | null
          notes: string | null
          observer_user_id: string | null
          patient_user_id: string | null
          province: string | null
          start_date: string
          tb_case_id: string | null
          treatment_phase: string | null
          updated_at: string | null
          video_session_url: string | null
        }
        ComputedFields: never
        Insert: {
          abandonment_risk?: string | null
          adherence_pct?: number | null
          bonus_paid_mzn?: number | null
          country_id?: string | null
          created_at?: string | null
          daily_meds?: Json | null
          district?: string | null
          end_date?: string | null
          id?: string
          last_taken_at?: string | null
          last_video_observation?: string | null
          missed_doses?: number | null
          notes?: string | null
          observer_user_id?: string | null
          patient_user_id?: string | null
          province?: string | null
          start_date: string
          tb_case_id?: string | null
          treatment_phase?: string | null
          updated_at?: string | null
          video_session_url?: string | null
        }
        Update: {
          abandonment_risk?: string | null
          adherence_pct?: number | null
          bonus_paid_mzn?: number | null
          country_id?: string | null
          created_at?: string | null
          daily_meds?: Json | null
          district?: string | null
          end_date?: string | null
          id?: string
          last_taken_at?: string | null
          last_video_observation?: string | null
          missed_doses?: number | null
          notes?: string | null
          observer_user_id?: string | null
          patient_user_id?: string | null
          province?: string | null
          start_date?: string
          tb_case_id?: string | null
          treatment_phase?: string | null
          updated_at?: string | null
          video_session_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tb_dot_records_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      triage_logs: {
        Row: {
          age: number | null
          ai_response: Json | null
          created_at: string
          duration: string | null
          id: string
          patient_id: string
          recommendation: string | null
          severity: string | null
          suggested_specialty: string | null
          symptoms: string
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          ai_response?: Json | null
          created_at?: string
          duration?: string | null
          id?: string
          patient_id: string
          recommendation?: string | null
          severity?: string | null
          suggested_specialty?: string | null
          symptoms: string
        }
        Update: {
          age?: number | null
          ai_response?: Json | null
          created_at?: string
          duration?: string | null
          id?: string
          patient_id?: string
          recommendation?: string | null
          severity?: string | null
          suggested_specialty?: string | null
          symptoms?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          id: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          id?: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_challenges: {
        Row: {
          challenge_id: string
          completed_at: string | null
          created_at: string
          current_value: number
          id: string
          progress_verified_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          completed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          progress_verified_at?: string | null
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          progress_verified_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_challenges_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_coupons: {
        Row: {
          coupon_id: string
          created_at: string
          id: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_id: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          coupon_id?: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_coupons_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      user_devices: {
        Row: {
          created_at: string
          fcm_token: string
          id: string
          platform: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fcm_token: string
          id?: string
          platform: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          fcm_token?: string
          id?: string
          platform?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_gamification: {
        Row: {
          created_at: string
          current_level: number
          experience_points: number
          id: string
          joy_coins: number
          last_check_in_date: string | null
          last_order_date: string | null
          neighborhoods_explored: string[] | null
          streak_days: number
          total_orders: number
          total_reviews: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_level?: number
          experience_points?: number
          id?: string
          joy_coins?: number
          last_check_in_date?: string | null
          last_order_date?: string | null
          neighborhoods_explored?: string[] | null
          streak_days?: number
          total_orders?: number
          total_reviews?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_level?: number
          experience_points?: number
          id?: string
          joy_coins?: number
          last_check_in_date?: string | null
          last_order_date?: string | null
          neighborhoods_explored?: string[] | null
          streak_days?: number
          total_orders?: number
          total_reviews?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_insurance: {
        Row: {
          activated_at: string | null
          created_at: string
          expires_at: string | null
          id: string
          member_number: string | null
          plan_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          member_number?: string | null
          plan_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activated_at?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          member_number?: string | null
          plan_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_insurance_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "insurance_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      user_notification_preferences: {
        Row: {
          consultation_updates: boolean
          created_at: string
          daily_health_checkin: boolean
          daily_health_recommendations: boolean
          order_updates: boolean
          quiet_hours_end: number
          quiet_hours_start: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consultation_updates?: boolean
          created_at?: string
          daily_health_checkin?: boolean
          daily_health_recommendations?: boolean
          order_updates?: boolean
          quiet_hours_end?: number
          quiet_hours_start?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          consultation_updates?: boolean
          created_at?: string
          daily_health_checkin?: boolean
          daily_health_recommendations?: boolean
          order_updates?: boolean
          quiet_hours_end?: number
          quiet_hours_start?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_referrals: {
        Row: {
          bonus_coins: number | null
          bonus_mzn: number | null
          completed_at: string | null
          created_at: string
          id: string
          paid_at: string | null
          professional_bonus_mzn: number
          professional_bonus_paid: boolean
          referral_code: string
          referred_id: string
          referred_role: string | null
          referrer_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          bonus_coins?: number | null
          bonus_mzn?: number | null
          completed_at?: string | null
          created_at?: string
          id?: string
          paid_at?: string | null
          professional_bonus_mzn?: number
          professional_bonus_paid?: boolean
          referral_code: string
          referred_id: string
          referred_role?: string | null
          referrer_id: string
          status?: string
        }
        Update: {
          bonus_coins?: number | null
          bonus_mzn?: number | null
          completed_at?: string | null
          created_at?: string
          id?: string
          paid_at?: string | null
          professional_bonus_mzn?: number
          professional_bonus_paid?: boolean
          referral_code?: string
          referred_id?: string
          referred_role?: string | null
          referrer_id?: string
          status?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          country_id: string | null
          created_at: string
          id: string
          province_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          country_id?: string | null
          created_at?: string
          id?: string
          province_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          country_id?: string | null
          created_at?: string
          id?: string
          province_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["id"]
          },
        ]
      }
      veterinary_clinics: {
        Row: {
          address: string | null
          avg_rating: number | null
          city: string | null
          country_id: string | null
          created_at: string | null
          description: string | null
          email: string | null
          emergency_24h: boolean | null
          id: string
          image_url: string | null
          is_active: boolean | null
          is_verified: boolean | null
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          name: string
          owner_id: string | null
          phone: string | null
          rating: number | null
          reviews_count: number | null
          services: string[] | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          avg_rating?: number | null
          city?: string | null
          country_id?: string | null
          created_at?: string | null
          description?: string | null
          email?: string | null
          emergency_24h?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_verified?: boolean | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          name: string
          owner_id?: string | null
          phone?: string | null
          rating?: number | null
          reviews_count?: number | null
          services?: string[] | null
          website?: string | null
        }
        Update: {
          address?: string | null
          avg_rating?: number | null
          city?: string | null
          country_id?: string | null
          created_at?: string | null
          description?: string | null
          email?: string | null
          emergency_24h?: boolean | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          is_verified?: boolean | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          name?: string
          owner_id?: string | null
          phone?: string | null
          rating?: number | null
          reviews_count?: number | null
          services?: string[] | null
          website?: string | null
        }
        Relationships: []
      }
      video_sessions: {
        Row: {
          consultation_id: string
          created_at: string
          created_by: string | null
          duration_seconds: number | null
          end_reason: string | null
          ended_at: string | null
          id: string
          participants: NonNullable<Json>
          provider: string
          room_id: string
          room_name: string | null
          room_url: string | null
          started_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consultation_id: string
          created_at?: string
          created_by?: string | null
          duration_seconds?: number | null
          end_reason?: string | null
          ended_at?: string | null
          id?: string
          participants?: NonNullable<Json>
          provider?: string
          room_id: string
          room_name?: string | null
          room_url?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          consultation_id?: string
          created_at?: string
          created_by?: string | null
          duration_seconds?: number | null
          end_reason?: string | null
          ended_at?: string | null
          id?: string
          participants?: NonNullable<Json>
          provider?: string
          room_id?: string
          room_name?: string | null
          room_url?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_sessions_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
        ]
      }
      vision_scans: {
        Row: {
          confidence_score: number | null
          created_at: string
          detected_date: string | null
          detected_doctor: string | null
          detected_facility: string | null
          detected_medications: Json | null
          detected_next_appointment: string | null
          detected_results: Json | null
          detected_test_name: string | null
          extracted_data: Json | null
          id: string
          image_url: string | null
          language_detected: string | null
          linked_lab_order_id: string | null
          linked_prescription_id: string | null
          model_used: string | null
          scan_type: string
          user_corrections: Json | null
          user_id: string
          was_corrected: boolean
          was_reviewed_by_user: boolean
        }
        ComputedFields: never
        Insert: {
          confidence_score?: number | null
          created_at?: string
          detected_date?: string | null
          detected_doctor?: string | null
          detected_facility?: string | null
          detected_medications?: Json | null
          detected_next_appointment?: string | null
          detected_results?: Json | null
          detected_test_name?: string | null
          extracted_data?: Json | null
          id?: string
          image_url?: string | null
          language_detected?: string | null
          linked_lab_order_id?: string | null
          linked_prescription_id?: string | null
          model_used?: string | null
          scan_type: string
          user_corrections?: Json | null
          user_id: string
          was_corrected?: boolean
          was_reviewed_by_user?: boolean
        }
        Update: {
          confidence_score?: number | null
          created_at?: string
          detected_date?: string | null
          detected_doctor?: string | null
          detected_facility?: string | null
          detected_medications?: Json | null
          detected_next_appointment?: string | null
          detected_results?: Json | null
          detected_test_name?: string | null
          extracted_data?: Json | null
          id?: string
          image_url?: string | null
          language_detected?: string | null
          linked_lab_order_id?: string | null
          linked_prescription_id?: string | null
          model_used?: string | null
          scan_type?: string
          user_corrections?: Json | null
          user_id?: string
          was_corrected?: boolean
          was_reviewed_by_user?: boolean
        }
        Relationships: []
      }
      voice_journals: {
        Row: {
          ai_insight: string | null
          ai_summary: string | null
          audio_url: string
          created_at: string
          detected_keywords: string[] | null
          detected_mood: string | null
          detected_symptoms: string[] | null
          duration_seconds: number
          id: string
          processing_status: string
          recorded_at: string
          transcript: string | null
          transcript_confidence: number | null
          transcript_language: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_insight?: string | null
          ai_summary?: string | null
          audio_url: string
          created_at?: string
          detected_keywords?: string[] | null
          detected_mood?: string | null
          detected_symptoms?: string[] | null
          duration_seconds?: number
          id?: string
          processing_status?: string
          recorded_at?: string
          transcript?: string | null
          transcript_confidence?: number | null
          transcript_language?: string | null
          user_id: string
        }
        Update: {
          ai_insight?: string | null
          ai_summary?: string | null
          audio_url?: string
          created_at?: string
          detected_keywords?: string[] | null
          detected_mood?: string | null
          detected_symptoms?: string[] | null
          duration_seconds?: number
          id?: string
          processing_status?: string
          recorded_at?: string
          transcript?: string | null
          transcript_confidence?: number | null
          transcript_language?: string | null
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          description: string | null
          id: string
          idempotency_key: string | null
          metadata: Json | null
          payment_method: string | null
          reference_id: string | null
          reference_type: string | null
          status: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          created_at?: string
          description?: string | null
          id?: string
          idempotency_key?: string | null
          metadata?: Json | null
          payment_method?: string | null
          reference_id?: string | null
          reference_type?: string | null
          status?: string
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          description?: string | null
          id?: string
          idempotency_key?: string | null
          metadata?: Json | null
          payment_method?: string | null
          reference_id?: string | null
          reference_type?: string | null
          status?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance_mzn: number
          country_id: string | null
          created_at: string
          currency: string
          total_deposited: number
          total_spent: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance_mzn?: number
          country_id?: string | null
          created_at?: string
          currency?: string
          total_deposited?: number
          total_spent?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance_mzn?: number
          country_id?: string | null
          created_at?: string
          currency?: string
          total_deposited?: number
          total_spent?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_messages: {
        Row: {
          created_at: string | null
          delivered_at: string | null
          id: string
          message_body: string
          metadata: Json | null
          phone_from: string | null
          phone_to: string
          read_at: string | null
          sent_at: string | null
          status: string
          template_name: string | null
          template_params: Json | null
          vertical: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          delivered_at?: string | null
          id?: string
          message_body: string
          metadata?: Json | null
          phone_from?: string | null
          phone_to: string
          read_at?: string | null
          sent_at?: string | null
          status?: string
          template_name?: string | null
          template_params?: Json | null
          vertical?: string | null
        }
        Update: {
          created_at?: string | null
          delivered_at?: string | null
          id?: string
          message_body?: string
          metadata?: Json | null
          phone_from?: string | null
          phone_to?: string
          read_at?: string | null
          sent_at?: string | null
          status?: string
          template_name?: string | null
          template_params?: Json | null
          vertical?: string | null
        }
        Relationships: []
      }
      withdrawal_requests: {
        Row: {
          admin_notes: string | null
          amount: number
          created_at: string
          destination: string
          destination_name: string | null
          id: string
          method: string
          processed_at: string | null
          processed_by: string | null
          status: string
          updated_at: string
          user_id: string
          user_notes: string | null
          wallet_tx_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          amount: number
          created_at?: string
          destination: string
          destination_name?: string | null
          id?: string
          method: string
          processed_at?: string | null
          processed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
          user_notes?: string | null
          wallet_tx_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          amount?: number
          created_at?: string
          destination?: string
          destination_name?: string | null
          id?: string
          method?: string
          processed_at?: string | null
          processed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          user_notes?: string | null
          wallet_tx_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      blood_donors_public: {
        Row: {
          blood_type: string | null
          city: string | null
          is_active: boolean | null
          is_available: boolean | null
          neighborhood: string | null
        }
        ComputedFields: never
        Insert: {
          blood_type?: string | null
          city?: string | null
          is_active?: boolean | null
          is_available?: boolean | null
          neighborhood?: string | null
        }
        Update: {
          blood_type?: string | null
          city?: string | null
          is_active?: boolean | null
          is_available?: boolean | null
          neighborhood?: string | null
        }
        Relationships: []
      }
      blood_requests_public: {
        Row: {
          blood_type: string | null
          city: string | null
          created_at: string | null
          deadline: string | null
          id: string | null
          status: string | null
          units_needed: number | null
          units_received: number | null
          urgency: string | null
        }
        ComputedFields: never
        Insert: {
          blood_type?: string | null
          city?: string | null
          created_at?: string | null
          deadline?: string | null
          id?: string | null
          status?: string | null
          units_needed?: number | null
          units_received?: number | null
          urgency?: string | null
        }
        Update: {
          blood_type?: string | null
          city?: string | null
          created_at?: string | null
          deadline?: string | null
          id?: string | null
          status?: string | null
          units_needed?: number | null
          units_received?: number | null
          urgency?: string | null
        }
        Relationships: []
      }
      pending_verifications: {
        Row: {
          country_code: string | null
          created_at: string | null
          details: Json | null
          entity_id: string | null
          full_name: string | null
          kind: string | null
          onboarding_progress: number | null
          onboarding_step: string | null
          phone: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      platform_settings_public: {
        Row: {
          key: string | null
          updated_at: string | null
          value: Json | null
        }
        ComputedFields: never
        Insert: {
          key?: string | null
          updated_at?: string | null
          value?: Json | null
        }
        Update: {
          key?: string | null
          updated_at?: string | null
          value?: Json | null
        }
        Relationships: []
      }
      referrals: {
        Row: {
          created_at: string | null
          id: string | null
          referral_code: string | null
          referrer_id: string | null
          reward_amount: number | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          referral_code?: string | null
          referrer_id?: string | null
          reward_amount?: never
          status?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          referral_code?: string | null
          referrer_id?: string | null
          reward_amount?: never
          status?: string | null
        }
        Relationships: []
      }
      triage_sessions: {
        Row: {
          created_at: string | null
          id: string | null
          patient_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          patient_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          patient_id?: string | null
        }
        Relationships: []
      }
      weekly_leaderboard: {
        Row: {
          avatar_url: string | null
          full_name: string | null
          joy_coins: number | null
          user_id: string | null
          user_level: number | null
          weekly_orders: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      ai_chat_usage_today: { Args: Record<PropertyKey, never>; Returns: number }
      approve_proposal: {
        Args: { p_id: string; p_notes?: string }
        Returns: Json
      }
      award_pulse_points: {
        Args: {
          p_article_id: string
          p_correct: number
          p_points_per_correct?: number
        }
        Returns: Json
      }
      award_referral_bonus: {
        Args: {
          _bonus_coins?: number
          _bonus_mzn?: number
          _referred_id: string
          _referrer_id: string
        }
        Returns: Json
      }
      book_consultation_atomic: {
        Args: {
          _coupon_id?: string
          _reason?: string
          _slot_id: string
          _use_wallet?: boolean
        }
        Returns: Json
      }
      bootstrap_admin: { Args: Record<PropertyKey, never>; Returns: Json }
      can_manage_blood_match: {
        Args: { p_request_id: string }
        Returns: boolean
      }
      cancel_health_voucher: {
        Args: { p_voucher_id: string }
        Returns: boolean
      }
      check_rate_limit: {
        Args: {
          _action: string
          _block_minutes?: number
          _identifier: string
          _max_attempts?: number
          _window_minutes?: number
        }
        Returns: Json
      }
      checkout_debit_order: {
        Args: {
          _amount: number
          _description?: string
          _order_id: string
          _user_id: string
        }
        Returns: Json
      }
      claim_challenge_reward: {
        Args: { p_challenge_id: string }
        Returns: Json
      }
      claim_referral_free_months: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      cleanup_expired_rate_limits: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      clear_rate_limit: {
        Args: { _action?: string; _identifier: string }
        Returns: undefined
      }
      confirm_mpesa_payment: {
        Args: { _id: string; _mpesa_tx_id?: string }
        Returns: Json
      }
      count_patient_referrals: { Args: { _user_id: string }; Returns: number }
      create_health_voucher: {
        Args: {
          p_amount: number
          p_category?: string
          p_days_valid?: number
          p_message?: string
          p_recipient_phone?: string
        }
        Returns: Json
      }
      create_order_atomic: {
        Args: {
          _delivery_address: string
          _delivery_fee: number
          _is_priority?: boolean
          _items?: Json
          _notes?: string
          _payment_method?: string
          _payment_phone?: string
          _prescription_id?: string
          _priority_level?: number
          _requires_cold_chain?: boolean
          _store_id: string
          _subtotal: number
          _total: number
          _user_id: string
        }
        Returns: Json
      }
      daily_check_in: { Args: Record<PropertyKey, never>; Returns: Json }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      deposit_savings: {
        Args: { p_amount: number; p_goal_id: string }
        Returns: Json
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      ensure_wallet: {
        Args: { _user_id: string }
        Returns: {
          balance_mzn: number
          country_id: string | null
          created_at: string
          currency: string
          total_deposited: number
          total_spent: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "wallets"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      gen_prescription_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_audit_log: {
        Args: {
          _action?: string
          _limit?: number
          _offset?: number
          _user_id?: string
        }
        Returns: {
          action: string
          actor_id: string
          created_at: string
          id: number
          new_data: Json
          old_data: Json
          record_id: string
          table_name: string
        }[]
      }
      get_doctor_license: {
        Args: { _doctor_id: string }
        Returns: {
          license_number: string
          license_url: string
        }[]
      }
      get_driver_vehicles: {
        Args: { p_driver_id: string }
        Returns: {
          brand: string
          color: string
          id: string
          is_primary: boolean
          is_verified: boolean
          license_plate: string
          model: string
          photo_back: string
          photo_front: string
          photo_interior: string
          photo_side: string
          vehicle_type: string
          year: number
        }[]
      }
      get_or_create_direct_thread: {
        Args: {
          _context_id?: string
          _context_type?: string
          _kind?: string
          _other: string
          _title?: string
        }
        Returns: string
      }
      get_profile_private: {
        Args: { _user_id: string }
        Returns: {
          avatar_url: string | null
          city: string | null
          country_id: string | null
          created_at: string
          default_city: string | null
          driver_selfie_url: string | null
          email: string | null
          email_prefs: NonNullable<Json>
          emola_number: string | null
          full_name: string | null
          health_certified: boolean
          id: string
          is_active: boolean | null
          is_available: boolean | null
          is_verified_driver: boolean
          last_login: string | null
          license_carta_url: string | null
          license_plate: string | null
          license_viatura_url: string | null
          mkesh_number: string | null
          mpesa_number: string | null
          onboarding_completed: boolean
          phone: string | null
          province_id: string | null
          referral_code: string | null
          referred_by: string | null
          total_earnings_mzn: number | null
          updated_at: string
          user_id: string
          user_type: string | null
          vehicle_brand: string | null
          vehicle_color: string | null
          vehicle_model: string | null
          vehicle_photo_urls: string[] | null
          vehicle_type: string | null
          vehicle_year: number | null
          verified_at: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_profiles_for_manager: {
        Args: { _limit?: number; _role?: string; _search?: string }
        Returns: {
          avatar_url: string
          city: string
          country_id: string
          created_at: string
          email: string
          full_name: string
          is_active: boolean
          onboarding_completed: boolean
          phone: string
          province_id: string
          roles: Json
          total_earnings_mzn: number
          user_id: string
          user_type: string
        }[]
      }
      get_user_roles: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"][]
      }
      global_activity_feed: { Args: { p_limit?: number }; Returns: Json }
      global_ops_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      has_active_subscription: {
        Args: { _audience: string; _user_id: string }
        Returns: boolean
      }
      has_free_premium: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      health_index: { Args: Record<PropertyKey, never>; Returns: Json }
      health_worker_sensitive: {
        Args: { _worker_id: string }
        Returns: {
          id: string
          id_document_url: string
          license_number: string
          license_url: string
        }[]
      }
      increment_content_clicks: {
        Args: { content_id: string }
        Returns: undefined
      }
      increment_content_views: {
        Args: { content_id: string }
        Returns: undefined
      }
      is_country_manager: {
        Args: { _country_id: string; _user_id: string }
        Returns: boolean
      }
      is_professional: { Args: { _user_id: string }; Returns: boolean }
      is_thread_participant: {
        Args: { _thread: string; _user: string }
        Returns: boolean
      }
      issue_payment_receipt: {
        Args: {
          _commission_rate: number
          _currency: string
          _discount: number
          _gross: number
          _metadata?: Json
          _paid: number
          _payee: string
          _payer: string
          _payment_method: string
          _reference_id: string
          _service_type: string
        }
        Returns: {
          amount_paid: number
          commission_amount: number
          commission_rate: number
          created_at: string
          currency: string
          discount_amount: number
          gross_amount: number
          id: string
          metadata: NonNullable<Json>
          net_payout: number
          payee_id: string | null
          payer_id: string
          payment_method: string
          receipt_number: string
          reference_id: string | null
          service_type: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "payment_receipts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      lab_order_set_result: {
        Args: { _order_id: string; _result_url: string }
        Returns: Json
      }
      list_patients_for_doctor: {
        Args: { _ids: string[] }
        Returns: {
          full_name: string
          phone: string
          user_id: string
        }[]
      }
      list_profiles_admin:
        | {
            Args: { _ids: string[] }
            Returns: {
              full_name: string
              phone: string
              user_id: string
            }[]
          }
        | {
            Args: {
              _country_id?: string
              _ids?: string[]
              _limit?: number
              _offset?: number
              _province_id?: string
              _search?: string
            }
            Returns: {
              avatar_url: string
              city: string
              country_id: string
              created_at: string
              email: string
              full_name: string
              is_active: boolean
              phone: string
              province_id: string
              roles: Json
              user_id: string
              user_type: string
            }[]
          }
      list_profiles_admin_full: {
        Args: {
          _country_id?: string
          _limit?: number
          _province_id?: string
          _role_filter?: string
          _search?: string
        }
        Returns: {
          avatar_url: string
          city: string
          country_id: string
          created_at: string
          email: string
          full_name: string
          is_active: boolean
          last_login: string
          license_plate: string
          onboarding_completed: boolean
          phone: string
          province_id: string
          roles: Json
          total_earnings_mzn: number
          user_id: string
          user_type: string
          vehicle_type: string
        }[]
      }
      list_public_clinic_doctors: {
        Args: { _clinic_id: string }
        Returns: {
          avatar_url: string
          clinic_id: string
          doctor_id: string
          full_name: string
          id: string
          is_verified: boolean
          joined_at: string
          role: string
          specialty_name: string
        }[]
      }
      list_public_doctors: {
        Args: { _specialty_id?: string }
        Returns: {
          avatar_url: string
          bio: string
          consultation_fee: number
          default_city: string
          full_name: string
          id: string
          is_available: boolean
          is_verified: boolean
          languages: string[]
          latitude: number
          longitude: number
          profile_avatar_url: string
          rating: number
          specialty_icon: string
          specialty_id: string
          specialty_name: string
          total_consultations: number
          user_id: string
          years_experience: number
        }[]
      }
      login_rate_check: { Args: { _email: string }; Returns: Json }
      manager_performance_ranking: {
        Args: { _days?: number }
        Returns: {
          active_users: number
          ape_visits: number
          art_adherence: number
          consultations_completed: number
          country_id: string
          declining: boolean
          email: string
          full_name: string
          manager_commission: number
          new_users: number
          province_id: string
          revenue: number
          revenue_previous: number
          revenue_recent: number
          role: string
          scope_label: string
          score: number
          total_users: number
          user_id: string
          users_previous: number
          users_recent: number
        }[]
      }
      mark_consultation_completed: { Args: { _id: string }; Returns: Json }
      match_ai_meds: {
        Args: {
          p_match_count?: number
          p_min_similarity?: number
          p_query_embedding: string
        }
        Returns: {
          description: string
          id: string
          image_url: string
          med_name: string
          similarity: number
        }[]
      }
      match_products_semantic: {
        Args: { p_max_results?: number; query_embedding: string }
        Returns: {
          price: number
          product_id: string
          product_name: string
          similarity: number
        }[]
      }
      match_scans_semantic: {
        Args: { p_max_results?: number; query_embedding: string }
        Returns: {
          scan: Json
          similarity: number
        }[]
      }
      moderate_ad: {
        Args: { _action: string; _id: string; _notes?: string }
        Returns: Json
      }
      moderate_lab: {
        Args: { _action: string; _lab_id: string; _notes?: string }
        Returns: Json
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      pay_service: {
        Args: {
          _coupon_id?: string
          _description?: string
          _gross_amount: number
          _provider_id?: string
          _ref_id: string
          _service_type: string
          _user_id: string
        }
        Returns: Json
      }
      professional_min_balance: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      redeem_coupon: {
        Args: { _coupon_id: string; _user_id: string }
        Returns: undefined
      }
      redeem_health_voucher: { Args: { p_code: string }; Returns: Json }
      redeem_referral_code: { Args: { p_code: string }; Returns: Json }
      referral_free_status: { Args: Record<PropertyKey, never>; Returns: Json }
      register_driver_vehicle: {
        Args: {
          p_brand: string
          p_color?: string
          p_driver_id: string
          p_license_carta_url?: string
          p_license_plate?: string
          p_license_viatura_url?: string
          p_model: string
          p_photo_back?: string
          p_photo_front?: string
          p_photo_side?: string
          p_vehicle_type: string
          p_year?: number
        }
        Returns: string
      }
      reject_mpesa_payment: {
        Args: { _id: string; _reason: string }
        Returns: Json
      }
      reject_proposal: {
        Args: { p_id: string; p_notes?: string }
        Returns: Json
      }
      reject_proposals_bulk: {
        Args: { _ids: string[]; _notes?: string }
        Returns: Json
      }
      request_withdrawal: {
        Args: {
          _amount: number
          _destination: string
          _destination_name?: string
          _method: string
          _notes?: string
        }
        Returns: Json
      }
      resolve_withdrawal: {
        Args: { _action: string; _id: string; _notes?: string }
        Returns: Json
      }
      rider_credit_earnings: {
        Args: {
          _amount: number
          _delivery_assignment_id?: string
          _description?: string
          _rider_user_id: string
        }
        Returns: Json
      }
      score_education_answers: {
        Args: { p_answers: number[]; p_article_id: string }
        Returns: number
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      start_free_trial: { Args: { p_plan_slug: string }; Returns: Json }
      submit_education_quiz: {
        Args: { p_answers: number[]; p_article_id: string }
        Returns: Json
      }
      update_vehicle_photos: {
        Args: {
          p_driver_id: string
          p_photo_back?: string
          p_photo_front?: string
          p_photo_interior?: string
          p_photo_side?: string
          p_vehicle_id: string
        }
        Returns: boolean
      }
      upsert_notification_preferences: {
        Args: {
          p_consultation_updates?: boolean
          p_daily_health_checkin?: boolean
          p_daily_health_recommendations?: boolean
          p_order_updates?: boolean
          p_quiet_hours_end?: number
          p_quiet_hours_start?: number
          p_user_id: string
        }
        Returns: undefined
      }
      validate_checkout_amounts: {
        Args: {
          _delivery_fee: number
          _item_count?: number
          _subtotal: number
          _total: number
        }
        Returns: Json
      }
      validate_coupon: {
        Args: {
          _code: string
          _event_type?: string
          _order_value?: number
          _service_type: string
          _user_id: string
        }
        Returns: Json
      }
      verify_prescription: {
        Args: { _code: string }
        Returns: {
          code: string
          doctor_license: string
          doctor_name: string
          emitted_at: string
          expires_at: string
          is_valid: boolean
          items_count: number
          patient_initials: string
          signature_hash: string
          status: string
        }[]
      }
      video_session_add_participant: {
        Args: { _role: string; _session_id: string; _user_id: string }
        Returns: undefined
      }
      video_session_end: {
        Args: { _reason?: string; _session_id: string }
        Returns: undefined
      }
      wallet_admin_adjust: {
        Args: {
          _amount: number
          _direction: string
          _reason: string
          _user_id: string
        }
        Returns: Json
      }
      wallet_credit: {
        Args: {
          _amount: number
          _description?: string
          _ref_id?: string
          _type?: string
          _user_id: string
        }
        Returns: Json
      }
      wallet_currency_for_country: {
        Args: { _country_id: string }
        Returns: string
      }
      wallet_debit: {
        Args: {
          _amount: number
          _description?: string
          _ref_id: string
          _service_type: string
          _user_id: string
        }
        Returns: Json
      }
      wallet_deposit: {
        Args: {
          _amount: number
          _method?: string
          _ref?: string
          _user_id: string
        }
        Returns: Json
      }
      wallet_refund: {
        Args: { _reason?: string; _tx_id: string }
        Returns: Json
      }
    }
    Enums: {
      app_role:
        | "customer"
        | "store_owner"
        | "driver"
        | "admin"
        | "doctor"
        | "clinic"
        | "insurance"
        | "country_manager"
        | "veterinary"
        | "hospital"
        | "lab"
        | "provincial_manager"
        | "regional_ceo"
        | "regional_manager"
        | "pharmacist"
        | "promoter"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "customer",
        "store_owner",
        "driver",
        "admin",
        "doctor",
        "clinic",
        "insurance",
        "country_manager",
        "veterinary",
        "hospital",
        "lab",
        "provincial_manager",
        "regional_ceo",
        "regional_manager",
        "pharmacist",
        "promoter",
      ],
    },
  },
} as const
