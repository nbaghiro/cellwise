CREATE TYPE "public"."keyboard" AS ENUM('mac', 'windows');--> statement-breakpoint
CREATE TABLE "progress" (
	"user_id" text NOT NULL,
	"exercise_id" text NOT NULL,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	CONSTRAINT "progress_user_id_exercise_id_pk" PRIMARY KEY("user_id","exercise_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"handle" text,
	"keyboard" "keyboard" DEFAULT 'mac' NOT NULL,
	"trial_started_at" timestamp with time zone,
	"stripe_customer_id" text,
	"pro_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_handle_unique" UNIQUE("handle")
);
--> statement-breakpoint
ALTER TABLE "progress" ADD CONSTRAINT "progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;