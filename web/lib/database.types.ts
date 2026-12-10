/**
 * ⚠️ HAND-WRITTEN STAND-IN. REPLACE WITH THE GENERATED FILE.
 *
 * Written by hand to match `supabase/migrations/0001_init.sql` exactly, in the same shape
 * `supabase gen types` produces (Row / Insert / Update / Relationships). As soon as the
 * Supabase project exists, overwrite this file with:
 *
 *   npx supabase gen types typescript --project-id <ref> --schema public > web/lib/database.types.ts
 *
 * Like the generator, text columns with a CHECK (...) IN (...) list are typed `string`.
 * The narrow unions live in `lib/types.ts`, so they survive regeneration.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      wilayas: {
        Row: {
          id: number;
          code: number | null;
          name_fr: string;
          name_ar: string;
          example_delivery_fee_da: number | null;
          example_stopdesk_fee_da: number | null;
          is_new_2026: boolean;
        };
        Insert: {
          id?: never;
          code?: number | null;
          name_fr: string;
          name_ar: string;
          example_delivery_fee_da?: number | null;
          example_stopdesk_fee_da?: number | null;
          is_new_2026?: boolean;
        };
        Update: {
          id?: never;
          code?: number | null;
          name_fr?: string;
          name_ar?: string;
          example_delivery_fee_da?: number | null;
          example_stopdesk_fee_da?: number | null;
          is_new_2026?: boolean;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: number;
          slug: string;
          name_en: string;
          name_fr: string;
          name_ar: string;
        };
        Insert: {
          id?: never;
          slug: string;
          name_en: string;
          name_fr: string;
          name_ar: string;
        };
        Update: {
          id?: never;
          slug?: string;
          name_en?: string;
          name_fr?: string;
          name_ar?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          role: string;
          plan: string;
          language: string;
          home_wilaya_id: number | null;
          category_ids: number[];
          monthly_budget_usd: number;
          onboarded: boolean;
          created_at: string;
          updated_at: string;
          last_login_at: string | null;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          role?: string;
          plan?: string;
          language?: string;
          home_wilaya_id?: number | null;
          category_ids?: number[];
          monthly_budget_usd?: number;
          onboarded?: boolean;
          created_at?: string;
          updated_at?: string;
          last_login_at?: string | null;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          role?: string;
          plan?: string;
          language?: string;
          home_wilaya_id?: number | null;
          category_ids?: number[];
          monthly_budget_usd?: number;
          onboarded?: boolean;
          created_at?: string;
          updated_at?: string;
          last_login_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_home_wilaya_id_fkey";
            columns: ["home_wilaya_id"];
            isOneToOne: false;
            referencedRelation: "wilayas";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          id: string;
          name: string;
          name_ar: string | null;
          category_id: number | null;
          description: string | null;
          cover_path: string | null;
          status: string;
          is_demo: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          name_ar?: string | null;
          category_id?: number | null;
          description?: string | null;
          cover_path?: string | null;
          status?: string;
          is_demo?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          name_ar?: string | null;
          category_id?: number | null;
          description?: string | null;
          cover_path?: string | null;
          status?: string;
          is_demo?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      index_jobs: {
        Row: {
          id: number;
          user_id: string | null;
          source: string;
          keywords: string[];
          hashtags: string[];
          profiles: string[];
          country: string | null;
          per_source: number | null;
          apify_run_id: string | null;
          status: string;
          found: number;
          added: number;
          skipped: number;
          error: string | null;
          created_at: string;
          started_at: string | null;
          finished_at: string | null;
        };
        Insert: {
          id?: never;
          user_id?: string | null;
          source: string;
          keywords?: string[];
          hashtags?: string[];
          profiles?: string[];
          country?: string | null;
          per_source?: number | null;
          apify_run_id?: string | null;
          status?: string;
          found?: number;
          added?: number;
          skipped?: number;
          error?: string | null;
          created_at?: string;
          started_at?: string | null;
          finished_at?: string | null;
        };
        Update: {
          id?: never;
          user_id?: string | null;
          source?: string;
          keywords?: string[];
          hashtags?: string[];
          profiles?: string[];
          country?: string | null;
          per_source?: number | null;
          apify_run_id?: string | null;
          status?: string;
          found?: number;
          added?: number;
          skipped?: number;
          error?: string | null;
          created_at?: string;
          started_at?: string | null;
          finished_at?: string | null;
        };
        Relationships: [];
      };
      items: {
        Row: {
          id: string;
          source: string;
          url: string;
          author: string | null;
          text: string | null;
          cover_url: string | null;
          plays: number;
          created: string | null;
          product_id: string | null;
          index_job_id: number | null;
          indexed_at: string;
          raw: Json | null;
        };
        Insert: {
          id: string;
          source: string;
          url: string;
          author?: string | null;
          text?: string | null;
          cover_url?: string | null;
          plays?: number;
          created?: string | null;
          product_id?: string | null;
          index_job_id?: number | null;
          indexed_at?: string;
          raw?: Json | null;
        };
        Update: {
          id?: string;
          source?: string;
          url?: string;
          author?: string | null;
          text?: string | null;
          cover_url?: string | null;
          plays?: number;
          created?: string | null;
          product_id?: string | null;
          index_job_id?: number | null;
          indexed_at?: string;
          raw?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "items_index_job_id_fkey";
            columns: ["index_job_id"];
            isOneToOne: false;
            referencedRelation: "index_jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      tiktok_details: {
        Row: {
          item_id: string;
          video_id: string | null;
          likes: number | null;
          comments: number | null;
          shares: number | null;
          saves: number | null;
          duration_s: number | null;
          hashtags: string[] | null;
          music: string | null;
          author_name: string | null;
          author_fans: number | null;
          author_avatar: string | null;
        };
        Insert: {
          item_id: string;
          video_id?: string | null;
          likes?: number | null;
          comments?: number | null;
          shares?: number | null;
          saves?: number | null;
          duration_s?: number | null;
          hashtags?: string[] | null;
          music?: string | null;
          author_name?: string | null;
          author_fans?: number | null;
          author_avatar?: string | null;
        };
        Update: {
          item_id?: string;
          video_id?: string | null;
          likes?: number | null;
          comments?: number | null;
          shares?: number | null;
          saves?: number | null;
          duration_s?: number | null;
          hashtags?: string[] | null;
          music?: string | null;
          author_name?: string | null;
          author_fans?: number | null;
          author_avatar?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "tiktok_details_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: true;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
        ];
      };
      meta_ad_details: {
        Row: {
          item_id: string;
          ad_archive_id: string | null;
          is_active: boolean | null;
          start_date: string | null;
          end_date: string | null;
          days_running: number | null;
          platforms: string[] | null;
          countries: string[] | null;
          cta: string | null;
          title: string | null;
          caption: string | null;
          link_description: string | null;
          landing_url: string | null;
          display_format: string | null;
          page_url: string | null;
          page_likes: number | null;
          page_avatar: string | null;
          cards: Json | null;
        };
        Insert: {
          item_id: string;
          ad_archive_id?: string | null;
          is_active?: boolean | null;
          start_date?: string | null;
          end_date?: string | null;
          days_running?: number | null;
          platforms?: string[] | null;
          countries?: string[] | null;
          cta?: string | null;
          title?: string | null;
          caption?: string | null;
          link_description?: string | null;
          landing_url?: string | null;
          display_format?: string | null;
          page_url?: string | null;
          page_likes?: number | null;
          page_avatar?: string | null;
          cards?: Json | null;
        };
        Update: {
          item_id?: string;
          ad_archive_id?: string | null;
          is_active?: boolean | null;
          start_date?: string | null;
          end_date?: string | null;
          days_running?: number | null;
          platforms?: string[] | null;
          countries?: string[] | null;
          cta?: string | null;
          title?: string | null;
          caption?: string | null;
          link_description?: string | null;
          landing_url?: string | null;
          display_format?: string | null;
          page_url?: string | null;
          page_likes?: number | null;
          page_avatar?: string | null;
          cards?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "meta_ad_details_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: true;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
        ];
      };
      ad_media: {
        Row: {
          id: number;
          item_id: string;
          kind: string;
          original_url: string | null;
          stored_path: string;
          bytes: number | null;
          position: number;
        };
        Insert: {
          id?: never;
          item_id: string;
          kind: string;
          original_url?: string | null;
          stored_path: string;
          bytes?: number | null;
          position?: number;
        };
        Update: {
          id?: never;
          item_id?: string;
          kind?: string;
          original_url?: string | null;
          stored_path?: string;
          bytes?: number | null;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: "ad_media_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
        ];
      };
      frames: {
        Row: {
          id: number;
          item_id: string;
          t_seconds: number | null;
          thumb_path: string | null;
          embedding: string;
        };
        Insert: {
          id?: never;
          item_id: string;
          t_seconds?: number | null;
          thumb_path?: string | null;
          embedding: string;
        };
        Update: {
          id?: never;
          item_id?: string;
          t_seconds?: number | null;
          thumb_path?: string | null;
          embedding?: string;
        };
        Relationships: [
          {
            foreignKeyName: "frames_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
        ];
      };
      searches: {
        Row: {
          id: number;
          user_id: string;
          image_hash: string;
          image_path: string | null;
          embedding: string | null;
          source_filter: string;
          product_id: string | null;
          status: string;
          error: string | null;
          created_at: string;
        };
        Insert: {
          id?: never;
          user_id: string;
          image_hash: string;
          image_path?: string | null;
          embedding?: string | null;
          source_filter?: string;
          product_id?: string | null;
          status?: string;
          error?: string | null;
          created_at?: string;
        };
        Update: {
          id?: never;
          user_id?: string;
          image_hash?: string;
          image_path?: string | null;
          embedding?: string | null;
          source_filter?: string;
          product_id?: string | null;
          status?: string;
          error?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "searches_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      search_results: {
        Row: {
          search_id: number;
          item_id: string;
          rank: number;
          score: number;
          best_frame_id: number | null;
          verified: boolean | null;
        };
        Insert: {
          search_id: number;
          item_id: string;
          rank: number;
          score: number;
          best_frame_id?: number | null;
          verified?: boolean | null;
        };
        Update: {
          search_id?: number;
          item_id?: string;
          rank?: number;
          score?: number;
          best_frame_id?: number | null;
          verified?: boolean | null;
        };
        Relationships: [
          {
            foreignKeyName: "search_results_search_id_fkey";
            columns: ["search_id"];
            isOneToOne: false;
            referencedRelation: "searches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "search_results_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "search_results_best_frame_id_fkey";
            columns: ["best_frame_id"];
            isOneToOne: false;
            referencedRelation: "frames";
            referencedColumns: ["id"];
          },
        ];
      };
      store_results: {
        Row: {
          id: number;
          image_hash: string;
          country: string;
          rank: number | null;
          title: string | null;
          url: string | null;
          shop: string | null;
          shop_icon: string | null;
          image_url: string | null;
          price_text: string | null;
          price_value: number | null;
          currency: string | null;
          in_stock: boolean | null;
          fetched_at: string;
        };
        Insert: {
          id?: never;
          image_hash: string;
          country?: string;
          rank?: number | null;
          title?: string | null;
          url?: string | null;
          shop?: string | null;
          shop_icon?: string | null;
          image_url?: string | null;
          price_text?: string | null;
          price_value?: number | null;
          currency?: string | null;
          in_stock?: boolean | null;
          fetched_at?: string;
        };
        Update: {
          id?: never;
          image_hash?: string;
          country?: string;
          rank?: number | null;
          title?: string | null;
          url?: string | null;
          shop?: string | null;
          shop_icon?: string | null;
          image_url?: string | null;
          price_text?: string | null;
          price_value?: number | null;
          currency?: string | null;
          in_stock?: boolean | null;
          fetched_at?: string;
        };
        Relationships: [];
      };
      supplier_offers: {
        Row: {
          id: number;
          image_hash: string;
          site: string;
          rank: number | null;
          product_url: string;
          title: string | null;
          price_usd: number | null;
          price_max_usd: number | null;
          original_price_usd: number | null;
          discount_pct: number | null;
          moq: number | null;
          sold: number | null;
          rating: number | null;
          reviews: number | null;
          supplier_name: string | null;
          supplier_url: string | null;
          supplier_location: string | null;
          supplier_years: number | null;
          badge: string | null;
          similarity: number | null;
          images: string[] | null;
          specs: Json | null;
          extra: Json | null;
          fetched_at: string;
        };
        Insert: {
          id?: never;
          image_hash: string;
          site: string;
          rank?: number | null;
          product_url: string;
          title?: string | null;
          price_usd?: number | null;
          price_max_usd?: number | null;
          original_price_usd?: number | null;
          discount_pct?: number | null;
          moq?: number | null;
          sold?: number | null;
          rating?: number | null;
          reviews?: number | null;
          supplier_name?: string | null;
          supplier_url?: string | null;
          supplier_location?: string | null;
          supplier_years?: number | null;
          badge?: string | null;
          similarity?: number | null;
          images?: string[] | null;
          specs?: Json | null;
          extra?: Json | null;
          fetched_at?: string;
        };
        Update: {
          id?: never;
          image_hash?: string;
          site?: string;
          rank?: number | null;
          product_url?: string;
          title?: string | null;
          price_usd?: number | null;
          price_max_usd?: number | null;
          original_price_usd?: number | null;
          discount_pct?: number | null;
          moq?: number | null;
          sold?: number | null;
          rating?: number | null;
          reviews?: number | null;
          supplier_name?: string | null;
          supplier_url?: string | null;
          supplier_location?: string | null;
          supplier_years?: number | null;
          badge?: string | null;
          similarity?: number | null;
          images?: string[] | null;
          specs?: Json | null;
          extra?: Json | null;
          fetched_at?: string;
        };
        Relationships: [];
      };
      supplier_offer_details: {
        Row: {
          product_url: string;
          site: string;
          title: string | null;
          images: string[] | null;
          video_url: string | null;
          price_tiers: Json | null;
          moq: number | null;
          unit: string | null;
          variants: Json | null;
          sku_count: number | null;
          stock: number | null;
          sold: number | null;
          specs: Json | null;
          shipping: Json | null;
          sample: Json | null;
          services: string[] | null;
          supplier: Json | null;
          reviews: Json | null;
          fetched_at: string;
        };
        Insert: {
          product_url: string;
          site: string;
          title?: string | null;
          images?: string[] | null;
          video_url?: string | null;
          price_tiers?: Json | null;
          moq?: number | null;
          unit?: string | null;
          variants?: Json | null;
          sku_count?: number | null;
          stock?: number | null;
          sold?: number | null;
          specs?: Json | null;
          shipping?: Json | null;
          sample?: Json | null;
          services?: string[] | null;
          supplier?: Json | null;
          reviews?: Json | null;
          fetched_at?: string;
        };
        Update: {
          product_url?: string;
          site?: string;
          title?: string | null;
          images?: string[] | null;
          video_url?: string | null;
          price_tiers?: Json | null;
          moq?: number | null;
          unit?: string | null;
          variants?: Json | null;
          sku_count?: number | null;
          stock?: number | null;
          sold?: number | null;
          specs?: Json | null;
          shipping?: Json | null;
          sample?: Json | null;
          services?: string[] | null;
          supplier?: Json | null;
          reviews?: Json | null;
          fetched_at?: string;
        };
        Relationships: [];
      };
      local_suppliers: {
        Row: {
          id: string;
          name: string;
          wilaya_id: number | null;
          city: string | null;
          address: string | null;
          phone: string | null;
          whatsapp: string | null;
          category_ids: number[];
          notes: string | null;
          verified: boolean;
          added_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          wilaya_id?: number | null;
          city?: string | null;
          address?: string | null;
          phone?: string | null;
          whatsapp?: string | null;
          category_ids?: number[];
          notes?: string | null;
          verified?: boolean;
          added_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          wilaya_id?: number | null;
          city?: string | null;
          address?: string | null;
          phone?: string | null;
          whatsapp?: string | null;
          category_ids?: number[];
          notes?: string | null;
          verified?: boolean;
          added_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "local_suppliers_wilaya_id_fkey";
            columns: ["wilaya_id"];
            isOneToOne: false;
            referencedRelation: "wilayas";
            referencedColumns: ["id"];
          },
        ];
      };
      local_supplier_prices: {
        Row: {
          id: string;
          local_supplier_id: string;
          product_id: string;
          price_da: number;
          moq: number | null;
          lead_days: number | null;
          observed_at: string;
          added_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          local_supplier_id: string;
          product_id: string;
          price_da: number;
          moq?: number | null;
          lead_days?: number | null;
          observed_at?: string;
          added_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          local_supplier_id?: string;
          product_id?: string;
          price_da?: number;
          moq?: number | null;
          lead_days?: number | null;
          observed_at?: string;
          added_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "local_supplier_prices_local_supplier_id_fkey";
            columns: ["local_supplier_id"];
            isOneToOne: false;
            referencedRelation: "local_suppliers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "local_supplier_prices_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_suppliers: {
        Row: {
          id: string;
          user_id: string;
          product_id: string;
          supplier_offer_id: number | null;
          local_supplier_id: string | null;
          is_preferred: boolean;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          product_id: string;
          supplier_offer_id?: number | null;
          local_supplier_id?: string | null;
          is_preferred?: boolean;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          product_id?: string;
          supplier_offer_id?: number | null;
          local_supplier_id?: string | null;
          is_preferred?: boolean;
          note?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_suppliers_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_suppliers_supplier_offer_id_fkey";
            columns: ["supplier_offer_id"];
            isOneToOne: false;
            referencedRelation: "supplier_offers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_suppliers_local_supplier_id_fkey";
            columns: ["local_supplier_id"];
            isOneToOne: false;
            referencedRelation: "local_suppliers";
            referencedColumns: ["id"];
          },
        ];
      };
      outcome_logs: {
        Row: {
          id: number;
          user_id: string;
          product_id: string;
          wilaya_id: number;
          period_start: string;
          period_end: string;
          orders_total: number;
          delivered: number;
          returned: number;
          sell_price_da: number | null;
          buy_price_da: number | null;
          ad_spend_da: number | null;
          delivery_fee_da: number | null;
          return_fee_da: number | null;
          channel: string | null;
          is_demo: boolean;
          created_at: string;
        };
        Insert: {
          id?: never;
          user_id: string;
          product_id: string;
          wilaya_id: number;
          period_start: string;
          period_end: string;
          orders_total: number;
          delivered?: number;
          returned?: number;
          sell_price_da?: number | null;
          buy_price_da?: number | null;
          ad_spend_da?: number | null;
          delivery_fee_da?: number | null;
          return_fee_da?: number | null;
          channel?: string | null;
          is_demo?: boolean;
          created_at?: string;
        };
        Update: {
          id?: never;
          user_id?: string;
          product_id?: string;
          wilaya_id?: number;
          period_start?: string;
          period_end?: string;
          orders_total?: number;
          delivered?: number;
          returned?: number;
          sell_price_da?: number | null;
          buy_price_da?: number | null;
          ad_spend_da?: number | null;
          delivery_fee_da?: number | null;
          return_fee_da?: number | null;
          channel?: string | null;
          is_demo?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "outcome_logs_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "outcome_logs_wilaya_id_fkey";
            columns: ["wilaya_id"];
            isOneToOne: false;
            referencedRelation: "wilayas";
            referencedColumns: ["id"];
          },
        ];
      };
      product_scores: {
        Row: {
          id: number;
          product_id: string;
          wilaya_id: number | null;
          winning_score: number;
          demand_score: number | null;
          delivered_rate: number | null;
          margin_score: number | null;
          competition_score: number | null;
          active_pages: number | null;
          sample_orders: number;
          sample_sellers: number;
          is_illustrative: boolean;
          explanation: Json | null;
          computed_at: string;
        };
        Insert: {
          id?: never;
          product_id: string;
          wilaya_id?: number | null;
          winning_score: number;
          demand_score?: number | null;
          delivered_rate?: number | null;
          margin_score?: number | null;
          competition_score?: number | null;
          active_pages?: number | null;
          sample_orders?: number;
          sample_sellers?: number;
          is_illustrative?: boolean;
          explanation?: Json | null;
          computed_at?: string;
        };
        Update: {
          id?: never;
          product_id?: string;
          wilaya_id?: number | null;
          winning_score?: number;
          demand_score?: number | null;
          delivered_rate?: number | null;
          margin_score?: number | null;
          competition_score?: number | null;
          active_pages?: number | null;
          sample_orders?: number;
          sample_sellers?: number;
          is_illustrative?: boolean;
          explanation?: Json | null;
          computed_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_scores_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_scores_wilaya_id_fkey";
            columns: ["wilaya_id"];
            isOneToOne: false;
            referencedRelation: "wilayas";
            referencedColumns: ["id"];
          },
        ];
      };
      profit_calcs: {
        Row: {
          id: number;
          user_id: string;
          product_id: string | null;
          wilaya_id: number | null;
          label: string | null;
          buy_price_da: number;
          sell_price_da: number;
          ad_cost_per_order_da: number;
          delivery_fee_da: number;
          return_fee_da: number;
          refusal_rate: number;
          profit_per_delivered_da: number | null;
          profit_per_100_orders_da: number | null;
          breakeven_refusal_rate: number | null;
          created_at: string;
        };
        Insert: {
          id?: never;
          user_id: string;
          product_id?: string | null;
          wilaya_id?: number | null;
          label?: string | null;
          buy_price_da: number;
          sell_price_da: number;
          ad_cost_per_order_da?: number;
          delivery_fee_da?: number;
          return_fee_da?: number;
          refusal_rate: number;
          profit_per_delivered_da?: number | null;
          profit_per_100_orders_da?: number | null;
          breakeven_refusal_rate?: number | null;
          created_at?: string;
        };
        Update: {
          id?: never;
          user_id?: string;
          product_id?: string | null;
          wilaya_id?: number | null;
          label?: string | null;
          buy_price_da?: number;
          sell_price_da?: number;
          ad_cost_per_order_da?: number;
          delivery_fee_da?: number;
          return_fee_da?: number;
          refusal_rate?: number;
          profit_per_delivered_da?: number | null;
          profit_per_100_orders_da?: number | null;
          breakeven_refusal_rate?: number | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profit_calcs_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profit_calcs_wilaya_id_fkey";
            columns: ["wilaya_id"];
            isOneToOne: false;
            referencedRelation: "wilayas";
            referencedColumns: ["id"];
          },
        ];
      };
      ad_kits: {
        Row: {
          id: number;
          user_id: string;
          product_id: string | null;
          language: string;
          tone: string | null;
          hook: string | null;
          body: string;
          cta: string | null;
          hashtags: string[] | null;
          suggested_price_da: number | null;
          target_wilaya_ids: number[];
          model: string | null;
          input_tokens: number | null;
          output_tokens: number | null;
          is_favorite: boolean;
          created_at: string;
        };
        Insert: {
          id?: never;
          user_id: string;
          product_id?: string | null;
          language: string;
          tone?: string | null;
          hook?: string | null;
          body: string;
          cta?: string | null;
          hashtags?: string[] | null;
          suggested_price_da?: number | null;
          target_wilaya_ids?: number[];
          model?: string | null;
          input_tokens?: number | null;
          output_tokens?: number | null;
          is_favorite?: boolean;
          created_at?: string;
        };
        Update: {
          id?: never;
          user_id?: string;
          product_id?: string | null;
          language?: string;
          tone?: string | null;
          hook?: string | null;
          body?: string;
          cta?: string | null;
          hashtags?: string[] | null;
          suggested_price_da?: number | null;
          target_wilaya_ids?: number[];
          model?: string | null;
          input_tokens?: number | null;
          output_tokens?: number | null;
          is_favorite?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ad_kits_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      import_partners: {
        Row: {
          id: string;
          name: string;
          city: string | null;
          wilaya_id: number | null;
          description: string | null;
          price_per_kg_da: number;
          trip_status: string;
          next_trip_date: string;
          return_date: string | null;
          transit_days_min: number | null;
          transit_days_max: number | null;
          min_weight_kg: number;
          services: string[];
          languages: string[];
          rating: number | null;
          orders_done: number;
          is_demo: boolean;
          active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          city?: string | null;
          wilaya_id?: number | null;
          description?: string | null;
          price_per_kg_da: number;
          trip_status: string;
          next_trip_date: string;
          return_date?: string | null;
          transit_days_min?: number | null;
          transit_days_max?: number | null;
          min_weight_kg?: number;
          services?: string[];
          languages?: string[];
          rating?: number | null;
          orders_done?: number;
          is_demo?: boolean;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          city?: string | null;
          wilaya_id?: number | null;
          description?: string | null;
          price_per_kg_da?: number;
          trip_status?: string;
          next_trip_date?: string;
          return_date?: string | null;
          transit_days_min?: number | null;
          transit_days_max?: number | null;
          min_weight_kg?: number;
          services?: string[];
          languages?: string[];
          rating?: number | null;
          orders_done?: number;
          is_demo?: boolean;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "import_partners_wilaya_id_fkey";
            columns: ["wilaya_id"];
            isOneToOne: false;
            referencedRelation: "wilayas";
            referencedColumns: ["id"];
          },
        ];
      };
      partner_conversations: {
        Row: {
          id: number;
          user_id: string;
          partner_id: string;
          import_request_id: number | null;
          created_at: string;
          last_message_at: string;
        };
        Insert: {
          id?: number;
          user_id?: string;
          partner_id: string;
          import_request_id?: number | null;
          created_at?: string;
          last_message_at?: string;
        };
        Update: {
          id?: number;
          user_id?: string;
          partner_id?: string;
          import_request_id?: number | null;
          created_at?: string;
          last_message_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "partner_conversations_partner_id_fkey";
            columns: ["partner_id"];
            isOneToOne: false;
            referencedRelation: "import_partners";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partner_conversations_import_request_id_fkey";
            columns: ["import_request_id"];
            isOneToOne: false;
            referencedRelation: "import_requests";
            referencedColumns: ["id"];
          },
        ];
      };
      partner_messages: {
        Row: {
          id: number;
          conversation_id: number;
          sender: string;
          body: string;
          created_at: string;
          read_at: string | null;
        };
        Insert: {
          id?: number;
          conversation_id: number;
          sender: string;
          body: string;
          created_at?: string;
          read_at?: string | null;
        };
        Update: {
          id?: number;
          conversation_id?: number;
          sender?: string;
          body?: string;
          created_at?: string;
          read_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "partner_messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "partner_conversations";
            referencedColumns: ["id"];
          },
        ];
      };
      import_requests: {
        Row: {
          id: number;
          user_id: string;
          partner: string;
          partner_id: string | null;
          supplier_offer_id: number | null;
          product_id: string | null;
          title: string | null;
          product_url: string | null;
          image_url: string | null;
          unit_price_usd: number | null;
          quantity: number;
          color: string | null;
          wilaya_id: number | null;
          notes: string | null;
          status: string;
          partner_ref: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          user_id?: string;
          partner?: string;
          partner_id?: string | null;
          supplier_offer_id?: number | null;
          product_id?: string | null;
          title?: string | null;
          product_url?: string | null;
          image_url?: string | null;
          unit_price_usd?: number | null;
          quantity: number;
          color?: string | null;
          wilaya_id?: number | null;
          notes?: string | null;
          status?: string;
          partner_ref?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: number;
          user_id?: string;
          partner?: string;
          partner_id?: string | null;
          supplier_offer_id?: number | null;
          product_id?: string | null;
          title?: string | null;
          product_url?: string | null;
          image_url?: string | null;
          unit_price_usd?: number | null;
          quantity?: number;
          color?: string | null;
          wilaya_id?: number | null;
          notes?: string | null;
          status?: string;
          partner_ref?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "import_requests_supplier_offer_id_fkey";
            columns: ["supplier_offer_id"];
            isOneToOne: false;
            referencedRelation: "supplier_offers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "import_requests_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "import_requests_wilaya_id_fkey";
            columns: ["wilaya_id"];
            isOneToOne: false;
            referencedRelation: "wilayas";
            referencedColumns: ["id"];
          },
        ];
      };
      watchlist: {
        Row: {
          user_id: string;
          product_id: string;
          wilaya_id: number | null;
          notify: boolean;
          created_at: string;
        };
        Insert: {
          user_id: string;
          product_id: string;
          wilaya_id?: number | null;
          notify?: boolean;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          product_id?: string;
          wilaya_id?: number | null;
          notify?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "watchlist_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "watchlist_wilaya_id_fkey";
            columns: ["wilaya_id"];
            isOneToOne: false;
            referencedRelation: "wilayas";
            referencedColumns: ["id"];
          },
        ];
      };
      alerts: {
        Row: {
          id: number;
          user_id: string;
          product_id: string | null;
          wilaya_id: number | null;
          kind: string;
          title: string;
          body: string | null;
          data: Json | null;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: never;
          user_id: string;
          product_id?: string | null;
          wilaya_id?: number | null;
          kind: string;
          title: string;
          body?: string | null;
          data?: Json | null;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: never;
          user_id?: string;
          product_id?: string | null;
          wilaya_id?: number | null;
          kind?: string;
          title?: string;
          body?: string | null;
          data?: Json | null;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "alerts_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "alerts_wilaya_id_fkey";
            columns: ["wilaya_id"];
            isOneToOne: false;
            referencedRelation: "wilayas";
            referencedColumns: ["id"];
          },
        ];
      };
      waitlist: {
        Row: {
          id: number;
          email: string;
          phone: string | null;
          wilaya_id: number | null;
          source: string | null;
          created_at: string;
        };
        Insert: {
          id?: never;
          email: string;
          phone?: string | null;
          wilaya_id?: number | null;
          source?: string | null;
          created_at?: string;
        };
        Update: {
          id?: never;
          email?: string;
          phone?: string | null;
          wilaya_id?: number | null;
          source?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "waitlist_wilaya_id_fkey";
            columns: ["wilaya_id"];
            isOneToOne: false;
            referencedRelation: "wilayas";
            referencedColumns: ["id"];
          },
        ];
      };
      api_usage: {
        Row: {
          id: number;
          user_id: string | null;
          provider: string;
          action: string;
          units: number | null;
          cost_usd: number;
          ref: string | null;
          created_at: string;
        };
        Insert: {
          id?: never;
          user_id?: string | null;
          provider: string;
          action: string;
          units?: number | null;
          cost_usd?: number;
          ref?: string | null;
          created_at?: string;
        };
        Update: {
          id?: never;
          user_id?: string | null;
          provider?: string;
          action?: string;
          units?: number | null;
          cost_usd?: number;
          ref?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      app_settings: {
        Row: {
          key: string;
          value: Json;
          note: string | null;
          updated_at: string;
        };
        Insert: {
          key: string;
          value: Json;
          note?: string | null;
          updated_at?: string;
        };
        Update: {
          key?: string;
          value?: Json;
          note?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      monthly_spend: {
        Row: {
          user_id: string | null;
          month: string | null;
          cost_usd: number | null;
          calls: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      is_admin: {
        Args: never;
        Returns: boolean;
      };
      match_frames: {
        Args: {
          query_embedding: string;
          source_filter?: string;
          match_count?: number;
          candidate_count?: number;
        };
        Returns: {
          item_id: string;
          frame_id: number;
          t_seconds: number;
          thumb_path: string;
          score: number;
        }[];
      };
      delivery_stats: {
        Args: { min_sellers?: number; since_days?: number };
        Returns: {
          product_id: string;
          wilaya_id: number;
          sellers: number;
          orders: number;
          delivered: number;
          returned: number;
          delivered_rate: number;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

/** Row type of a table or view: `Tables<"products">`. Same name as the generated helper. */
export type Tables<T extends keyof PublicSchema["Tables"] | keyof PublicSchema["Views"]> =
  T extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][T]["Row"]
    : T extends keyof PublicSchema["Views"]
      ? PublicSchema["Views"][T]["Row"]
      : never;

export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
