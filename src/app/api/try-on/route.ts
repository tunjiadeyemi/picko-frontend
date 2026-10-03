import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProductType } from "@/lib/product-types";
import { runVirtualTryOn } from "@/lib/tryon";

export const maxDuration = 300;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const productId = body.productId as string | undefined;
    if (!productId) {
      return NextResponse.json({ error: "productId required" }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("fittings_image_url")
      .eq("id", user.id)
      .single();

    if (!profile?.fittings_image_url) {
      return NextResponse.json(
        {
          error: "Add your fittings photo in Settings first",
          code: "MISSING_FITTINGS",
        },
        { status: 400 },
      );
    }

    const { data: product } = await supabase
      .from("products")
      .select("*")
      .eq("id", productId)
      .single();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const typeMeta = getProductType(product.product_type);
    const category = typeMeta?.category ?? "upper_body";

    const { data: tryonRow, error: insertError } = await supabase
      .from("tryons")
      .insert({
        user_id: user.id,
        product_id: productId,
        status: "pending",
      })
      .select("id")
      .single();

    if (insertError || !tryonRow) {
      return NextResponse.json(
        { error: insertError?.message || "Could not start try-on" },
        { status: 500 },
      );
    }

    try {
      const resultUrl = await runVirtualTryOn({
        personImageUrl: profile.fittings_image_url,
        productImageUrl: product.image_url,
        category,
      });

      // Re-upload result into our storage for stability
      let storedUrl = resultUrl;
      try {
        const imgRes = await fetch(resultUrl);
        const bytes = await imgRes.arrayBuffer();
        const path = `${user.id}/${tryonRow.id}.png`;
        const { error: uploadError } = await supabase.storage
          .from("tryon-results")
          .upload(path, bytes, { contentType: "image/png", upsert: true });
        if (!uploadError) {
          const { data } = supabase.storage.from("tryon-results").getPublicUrl(path);
          storedUrl = data.publicUrl;
        }
      } catch {
        // Keep remote URL if re-upload fails
      }

      await supabase
        .from("tryons")
        .update({ status: "succeeded", result_image_url: storedUrl })
        .eq("id", tryonRow.id);

      return NextResponse.json({
        tryonId: tryonRow.id,
        resultImageUrl: storedUrl,
        productType: product.product_type,
        category,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Try-on failed";
      await supabase
        .from("tryons")
        .update({ status: "failed", error_message: message })
        .eq("id", tryonRow.id);
      return NextResponse.json({ error: message }, { status: 502 });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
