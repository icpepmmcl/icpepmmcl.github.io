import { withSupabase } from "npm:@supabase/server@1";
import { imageBucket, mergePost, saveImages } from "./images.ts";
import { getStartDate, normalizePosts, readCachedPosts } from "./posts.ts";
import type { FacebookPost } from "./posts.ts";

const dataset = "gd_lkaxegm826bjpoo9m5";
const pageUrl = "https://www.facebook.com/icpepmmcl";

// A sync that is still unfinished after this long is abandoned by the next trigger.
const staleAfterMs = 12 * 60 * 60 * 1000;

export default {
  fetch: withSupabase({ auth: "secret" }, async (request, { supabaseAdmin }) => {
    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    try {
      const { action } = await request.json();

      // "trigger_full" collects every post since the cutoff, not only recent ones.
      const isTrigger = action === "trigger" || action === "trigger_full";

      if (!isTrigger && action !== "poll") {
        return new Response("Invalid action", { status: 400 });
      }

      const apiKey = Deno.env.get("BRIGHT_DATA_API_KEY");

      if (!apiKey) {
        throw new Error("BRIGHT_DATA_API_KEY is not configured.");
      }

      const headers = {
        Authorization: `Bearer ${apiKey}`,
      };

      const { data: state, error: stateError } = await supabaseAdmin
        .from("facebook_sync_state")
        .select("snapshot_id, started_at")
        .eq("id", true)
        .single();

      if (stateError) throw stateError;

      if (isTrigger) {
        const staleBefore = new Date(Date.now() - staleAfterMs).toISOString();

        const { data: claim, error: claimError } = await supabaseAdmin
          .from("facebook_sync_state")
          .update({
            snapshot_id: "starting",
            started_at: new Date().toISOString(),
          })
          .eq("id", true)
          .or(
            `snapshot_id.is.null,started_at.is.null,started_at.lt."${staleBefore}"`,
          )
          .select("id")
          .maybeSingle();

        if (claimError) throw claimError;

        if (!claim) {
          return Response.json({ status: "already_pending" });
        }

        try {
          const { data: feed, error: readError } = await supabaseAdmin
            .from("facebook_feed")
            .select("posts")
            .eq("id", true)
            .single();

          if (readError) throw readError;

          const startDate = getStartDate(
            action === "trigger_full" ? [] : readCachedPosts(feed.posts),
          );

          const url = new URL(
            "https://api.brightdata.com/datasets/v3/trigger",
          );

          url.searchParams.set("dataset_id", dataset);
          url.searchParams.set("include_errors", "true");

          const response = await fetch(url, {
            method: "POST",
            headers: {
              ...headers,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              input: [{
                url: pageUrl,
                start_date: startDate,
                num_of_posts: 24,
              }],
            }),
          });

          if (!response.ok) {
            const detail = (await response.text())
              .replaceAll(apiKey, "[redacted]")
              .slice(0, 1000);

            console.error("Bright Data response:", detail);

            throw new Error(
              `Bright Data trigger failed (${response.status}).`,
            );
          }

          const result = await response.json();

          if (
            typeof result.snapshot_id !== "string" ||
            !/^sd_[a-zA-Z0-9_-]+$/.test(result.snapshot_id)
          ) {
            throw new Error("Bright Data returned an invalid snapshot ID.");
          }

          const { error } = await supabaseAdmin
            .from("facebook_sync_state")
            .update({ snapshot_id: result.snapshot_id })
            .eq("id", true)
            .eq("snapshot_id", "starting");

          if (error) throw error;

          return Response.json({ status: "pending" });
        } catch (error) {
          const { error: clearError } = await supabaseAdmin
            .from("facebook_sync_state")
            .update({
              snapshot_id: null,
              started_at: null,
            })
            .eq("id", true)
            .eq("snapshot_id", "starting");

          if (clearError) {
            console.error("Could not clear the failed trigger:", clearError);
          }

          throw error;
        }
      }

      if (!state.snapshot_id) {
        return Response.json({ status: "idle" });
      }

      if (state.snapshot_id === "starting") {
        const expired =
          !state.started_at ||
          Date.now() - Date.parse(state.started_at) > 10 * 60 * 1000;

        if (expired) {
          const { error } = await supabaseAdmin
            .from("facebook_sync_state")
            .update({
              snapshot_id: null,
              started_at: null,
            })
            .eq("id", true)
            .eq("snapshot_id", "starting");

          if (error) throw error;

          throw new Error("Facebook sync trigger did not complete.");
        }

        return Response.json({ status: "starting" });
      }

      const snapshotId = encodeURIComponent(state.snapshot_id);

      const progressResponse = await fetch(
        `https://api.brightdata.com/datasets/v3/progress/${snapshotId}`,
        { headers },
      );

      if (!progressResponse.ok) {
        throw new Error(
          `Bright Data progress failed (${progressResponse.status}).`,
        );
      }

      const progress = await progressResponse.json();

      if (progress.status === "starting" || progress.status === "running") {
        return Response.json({ status: progress.status });
      }

      if (progress.status === "failed" || progress.status === "canceled") {
        const { error } = await supabaseAdmin
          .from("facebook_sync_state")
          .update({
            snapshot_id: null,
            started_at: null,
          })
          .eq("id", true)
          .eq("snapshot_id", state.snapshot_id);

        if (error) throw error;

        throw new Error(`Bright Data snapshot ${progress.status}.`);
      }

      if (progress.status !== "ready") {
        throw new Error("Bright Data returned an unknown snapshot status.");
      }

      const snapshotResponse = await fetch(
        `https://api.brightdata.com/datasets/v3/snapshot/${snapshotId}?format=json`,
        { headers },
      );

      if (!snapshotResponse.ok) {
        throw new Error(
          `Bright Data snapshot download failed (${snapshotResponse.status}).`,
        );
      }

      const newPosts = normalizePosts(await snapshotResponse.json());

      const { data: feed, error: readError } = await supabaseAdmin
        .from("facebook_feed")
        .select("posts")
        .eq("id", true)
        .single();

      if (readError) throw readError;

      const merged = new Map<string, FacebookPost>(
        readCachedPosts(feed.posts).map((post) => [post.id, post]),
      );

      for (const post of newPosts) {
        merged.set(post.id, mergePost(merged.get(post.id), post));
      }

      const latestPosts = [...merged.values()]
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        .slice(0, 24);

      const posts = await saveImages(
        latestPosts,
        supabaseAdmin.storage.from(imageBucket),
      );

      const { error: feedError } = await supabaseAdmin
        .from("facebook_feed")
        .update({
          posts,
          synced_at: new Date().toISOString(),
        })
        .eq("id", true);

      if (feedError) throw feedError;

      const { error: clearError } = await supabaseAdmin
        .from("facebook_sync_state")
        .update({
          snapshot_id: null,
          started_at: null,
        })
        .eq("id", true)
        .eq("snapshot_id", state.snapshot_id);

      if (clearError) throw clearError;

      return Response.json({
        status: "complete",
        count: posts.length,
      });
    } catch (error) {
      console.error("Facebook sync failed:", error);

      return new Response("Facebook sync failed; see function logs.", {
        status: 500,
      });
    }
  }),
};
