CREATE TYPE "public"."job_status" AS ENUM('queued', 'running', 'done', 'failed', 'canceled');--> statement-breakpoint
CREATE TYPE "public"."usage_channel" AS ENUM('web', 'api', 'extension', 'import', 'system');--> statement-breakpoint
CREATE TYPE "public"."usage_op" AS ENUM('summarize', 'chat', 'embed', 'api_request', 'webhook_delivery', 'import_item');--> statement-breakpoint
CREATE TYPE "public"."usage_status" AS ENUM('pending', 'ok', 'error');--> statement-breakpoint
CREATE TABLE "apikey" (
	"id" text PRIMARY KEY NOT NULL,
	"config_id" text DEFAULT 'default' NOT NULL,
	"name" text,
	"start" text,
	"reference_id" text NOT NULL,
	"prefix" text,
	"key" text NOT NULL,
	"refill_interval" integer,
	"refill_amount" integer,
	"last_refill_at" timestamp,
	"enabled" boolean DEFAULT true,
	"rate_limit_enabled" boolean DEFAULT true,
	"rate_limit_time_window" integer,
	"rate_limit_max" integer,
	"request_count" integer DEFAULT 0,
	"remaining" integer,
	"last_request" timestamp,
	"expires_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"permissions" text,
	"metadata" text
);
--> statement-breakpoint
CREATE TABLE "job" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"payload" jsonb NOT NULL,
	"status" "job_status" DEFAULT 'queued' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"max_attempts" integer DEFAULT 8 NOT NULL,
	"run_at" timestamp with time zone DEFAULT now() NOT NULL,
	"locked_until" timestamp with time zone,
	"last_error" text,
	"group_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "rate_limit_bucket" (
	"key" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "rate_limit_bucket_key_window_start_pk" PRIMARY KEY("key","window_start")
);
--> statement-breakpoint
CREATE TABLE "usage_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"op" "usage_op" NOT NULL,
	"channel" "usage_channel" NOT NULL,
	"status" "usage_status" NOT NULL,
	"error_code" text,
	"user_id" text,
	"api_key_id" text,
	"model" text,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"cached_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"reasoning_tokens" integer DEFAULT 0 NOT NULL,
	"cost_micros" bigint DEFAULT 0 NOT NULL,
	"fetch_ms" integer,
	"extract_ms" integer,
	"llm_ms" integer,
	"total_ms" integer,
	"domain" text,
	"meta" jsonb
);
--> statement-breakpoint
DROP INDEX "summary_user_created_idx";--> statement-breakpoint
ALTER TABLE "session" ADD COLUMN "impersonated_by" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "role" text DEFAULT 'user';--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "banned" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "ban_reason" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "ban_expires" timestamp;--> statement-breakpoint
ALTER TABLE "summary" ADD COLUMN "article_text" text;--> statement-breakpoint
ALTER TABLE "summary" ADD COLUMN "source" "usage_channel" DEFAULT 'web' NOT NULL;--> statement-breakpoint
ALTER TABLE "summary" ADD COLUMN "indexed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "summary" ADD COLUMN "share_slug" text;--> statement-breakpoint
ALTER TABLE "summary" ADD COLUMN "shared_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "summary" ADD COLUMN "view_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "apikey" ADD CONSTRAINT "apikey_reference_id_user_id_fk" FOREIGN KEY ("reference_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usage_event" ADD CONSTRAINT "usage_event_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "apikey_key_idx" ON "apikey" USING btree ("key");--> statement-breakpoint
CREATE INDEX "apikey_reference_id_idx" ON "apikey" USING btree ("reference_id");--> statement-breakpoint
CREATE INDEX "apikey_config_id_idx" ON "apikey" USING btree ("config_id");--> statement-breakpoint
CREATE INDEX "job_ready_idx" ON "job" USING btree ("run_at") WHERE "job"."status" in ('queued', 'running');--> statement-breakpoint
CREATE INDEX "job_kind_status_idx" ON "job" USING btree ("kind","status");--> statement-breakpoint
CREATE INDEX "job_group_idx" ON "job" USING btree ("group_key");--> statement-breakpoint
CREATE INDEX "usage_event_at_idx" ON "usage_event" USING btree ("at");--> statement-breakpoint
CREATE INDEX "usage_event_op_at_idx" ON "usage_event" USING btree ("op","at");--> statement-breakpoint
CREATE INDEX "usage_event_user_at_idx" ON "usage_event" USING btree ("user_id","at");--> statement-breakpoint
CREATE INDEX "usage_event_domain_at_idx" ON "usage_event" USING btree ("domain","at");--> statement-breakpoint
CREATE INDEX "usage_event_api_key_at_idx" ON "usage_event" USING btree ("api_key_id","at");--> statement-breakpoint
CREATE INDEX "summary_user_url_idx" ON "summary" USING btree ("user_id","url");--> statement-breakpoint
CREATE UNIQUE INDEX "summary_share_slug_idx" ON "summary" USING btree ("share_slug");--> statement-breakpoint
CREATE INDEX "summary_user_created_idx" ON "summary" USING btree ("user_id","created_at","id");