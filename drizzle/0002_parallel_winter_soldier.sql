CREATE TYPE "public"."import_item_status" AS ENUM('queued', 'running', 'succeeded', 'failed', 'skipped_duplicate', 'over_quota', 'canceled');--> statement-breakpoint
CREATE TYPE "public"."import_job_status" AS ENUM('queued', 'running', 'completed', 'canceled');--> statement-breakpoint
CREATE TYPE "public"."import_source_kind" AS ENUM('urls', 'feed');--> statement-breakpoint
CREATE TABLE "import_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"url" text NOT NULL,
	"normalized_url" text NOT NULL,
	"position" integer NOT NULL,
	"status" "import_item_status" DEFAULT 'queued' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"summary_id" uuid,
	"error_code" text,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "import_job" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"source_kind" "import_source_kind" NOT NULL,
	"source_label" text NOT NULL,
	"feed_url" text,
	"status" "import_job_status" DEFAULT 'queued' NOT NULL,
	"total" integer DEFAULT 0 NOT NULL,
	"succeeded" integer DEFAULT 0 NOT NULL,
	"failed" integer DEFAULT 0 NOT NULL,
	"skipped" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "import_item" ADD CONSTRAINT "import_item_job_id_import_job_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."import_job"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_item" ADD CONSTRAINT "import_item_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_item" ADD CONSTRAINT "import_item_summary_id_summary_id_fk" FOREIGN KEY ("summary_id") REFERENCES "public"."summary"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_job" ADD CONSTRAINT "import_job_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "import_item_job_url_idx" ON "import_item" USING btree ("job_id","normalized_url");--> statement-breakpoint
CREATE INDEX "import_item_job_position_idx" ON "import_item" USING btree ("job_id","position");--> statement-breakpoint
CREATE INDEX "import_item_active_idx" ON "import_item" USING btree ("status","user_id") WHERE "import_item"."status" in ('queued', 'running');--> statement-breakpoint
CREATE INDEX "import_job_user_created_idx" ON "import_job" USING btree ("user_id","created_at");