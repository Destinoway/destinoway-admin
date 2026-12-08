"use client";

import { App } from "antd";
import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";
import {
  getCMSPageApi,
  getCMSPageBySlugApi,
  previewSlugApi,
} from "../api/cms.service";
import { useCMS } from "./useCMS";
import { slugify } from "../utils/cmsUrl";
import { normalizeCityMeta } from "../utils/cityMeta";

export default function useCMSForm({ id, form }) {
  const router = useRouter();
  const { message } = App.useApp();
  const { createCMS, updateCMS } = useCMS({}, false);

  useEffect(() => {
    if (!id) return;

    const load = async () => {
      try {
        const page = await getCMSPageApi(id);

        form.setFieldsValue({
          ...page, 
          blogMeta: {
            ...page?.blogMeta,
            featuredImage: page?.featuredImage ?? page?.blogMeta?.featuredImage,
          },
          keywords: page?.keywords?.join(", "),
          cityMeta: normalizeCityMeta(page?.data?.cityMeta, page?.entityId),

          selectedCity: page?.data?.cityMeta?.destinationId || page?.entityId,

          selectedHotel:
            page?.data?.hotelMeta?.supplierHotelId ||
            page?.data?.hotelMeta?.hotelId ||
            page?.entityId,

          data: page?.data,

          entityId: page?.entityId,
          url: page?.url,
          savedIsPublished: page?.isPublished,
          canonicalUrl: page?.canonicalUrl ?? "",
          featuredImageAlt: page?.featuredImageAlt ?? "",
        });
      } catch {
        message.error("Failed to load page");
      }
    };

    load();
  }, [id, form, message]);

  const previewSlug = useCallback(async () => {
    const values = form.getFieldsValue(true);

    if (values.entityType === "hotelListing" && !slugify(values.data?.citySlug)) return;
    if (!values.title && !values.slug) return;

    // Static / Marketing
    if (
      (values.entityType === "static" || values.entityType === "marketing") &&
      !values.title
    ) {
      return;
    }

    // Hotel City
    if (values.entityType === "hotelCity" && !values.cityMeta?.destination) {
      return;
    }

    // Hotel
    if (values.entityType === "hotel" && !values?.data?.hotelMeta?.hotelName) {
      return;
    }

    try {
      const payload = {
        title: values.title,
        entityType: values.entityType,
        slug: slugify(values.slug) || undefined,
        entityId: values.entityType === "hotelListing" ? null : values.entityId,
        data: {
          cityMeta: values.cityMeta || null,
          ...(values.entityType === "hotelListing" && {
            citySlug: slugify(values.data?.citySlug),
          }),
          hotelMeta: values?.data?.hotelMeta || null,
        },
      };

      const res = await previewSlugApi(payload);

      const current = form.getFieldsValue(true);
      if (
        current.title === values.title &&
        current.slug === values.slug &&
        current.entityType === values.entityType &&
        current.entityId === values.entityId &&
        current.cityMeta === values.cityMeta &&
        current.data?.hotelMeta === values.data?.hotelMeta &&
        current.data?.citySlug === values.data?.citySlug
      ) {
        form.setFieldValue("url", res?.url);
      }
    } catch (err) {
      console.log(err);
    }
  }, [form]);

  const showFieldErrors = (fields) => {
    form.setFields(fields);
    form.scrollToField(fields[0].name, { focus: true });
  };

  const handleSubmit = async () => {
    const formValues = form.getFieldsValue(true);

    if (formValues.entityType === "hotelCity") {
      const c = formValues.cityMeta;
      const hasCoords =
        (c?.coordinates?.lat ?? c?.latitude) != null &&
        (c?.coordinates?.long ?? c?.longitude) != null;
      if (!c?.destination || !c?.destinationId || !hasCoords) {
        showFieldErrors([{
          name: "selectedCity",
          errors: [!c?.destination || !c?.destinationId
            ? "Search for and select the city again to load its destination details."
            : "This destination has missing coordinates. Search for the city and select it from the results to refresh its details."],
        }]);
        return;
      }
    }

    if (formValues.entityType === "hotel") {
      if (!formValues.cityMeta?.destination || !formValues.entityId) {
        showFieldErrors(!formValues.cityMeta?.destination
          ? [{ name: "selectedCity", errors: ["Select a destination to load its city details."] }]
          : [{ name: "selectedHotel", errors: ["Select a hotel to load its details."] }]);
        return;
      }
    }

    const listing = formValues.entityType === "hotelListing";
    const citySlug = slugify(formValues.data?.citySlug);
    const finalSlug = slugify(
      formValues.slug || (listing ? formValues.title : ""),
    );
    if (listing && (!citySlug || !finalSlug)) {
      const fields = [];
      if (!finalSlug) {
        fields.push({ name: "slug", errors: ["Enter a valid page slug."] });
      }
      if (!citySlug) {
        fields.push({ name: ["data", "citySlug"], errors: ["Enter a valid city slug."] });
      }
      showFieldErrors(fields);
      return;
    }
    if (finalSlug !== (formValues.slug || "")) {
      form.setFieldsValue({ slug: finalSlug });
    }

    if (finalSlug) {
      try {
        const existing = await getCMSPageBySlugApi(finalSlug);
        if (existing && (existing._id || existing.id) !== id) {
          showFieldErrors([{
            name: "slug",
            errors: [`Slug "${finalSlug}" already exists. Please change it.`],
          }]);
          return;
        }
      } catch (err) {
        if (err?.response?.status !== 404) {
          showFieldErrors([{
            name: "slug",
            errors: ["Could not verify whether this slug is available. Try saving again."],
          }]);
          return;
        }
      }
    }

    try {
      const payload = {
        title: formValues.title,
        ...(finalSlug && { slug: finalSlug }),
        entityType: formValues.entityType,
        description: formValues.description,
        featuredImage: formValues?.blogMeta?.featuredImage,
        featuredImageAlt: (formValues.featuredImageAlt ?? "").trim(),
        entityId: listing ? null : formValues.entityId,
        metaTitle: formValues.metaTitle,
        metaDescription: formValues.metaDescription,
        canonicalUrl: (formValues.canonicalUrl ?? "").trim(),
        isPublished: formValues.isPublished,
        categoryId: formValues.categoryId,
        keywords: (formValues?.keywords || "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        data: {
          ...(formValues?.data || {}),
          cityMeta: formValues?.cityMeta || null,
          ...(listing && { citySlug, hotelMeta: null }),
        },
      };

      const response = id
        ? await updateCMS.mutateAsync({ id, data: payload })
        : await createCMS.mutateAsync(payload);
      const savedPage = response?.data;
      const savedId = savedPage?._id || savedPage?.id || id;
      form.setFieldsValue({
        slug: savedPage?.slug ?? finalSlug,
        url: savedPage?.url ?? (id ? (await getCMSPageApi(id))?.url : ""),
        savedIsPublished: savedPage?.isPublished ?? payload.isPublished,
      });
      await verifyPublishedPage(savedPage);
      if (!id && savedId) {
        router.replace(`/dashboard/cms/edit/${savedId}`);
      }
    } catch (err) {
      const apiMessage = err?.response?.data?.message;
      // The API client already toasts the error; also pin slug errors to the field.
      if (/slug/i.test(apiMessage || "")) {
        showFieldErrors([{ name: "slug", errors: [apiMessage] }]);
      }
    }
  };

  const verifyPublishedPage = async (page) => {
    if (!page?.isPublished || !page?.slug) return;

    try {
      const publicPage = await getCMSPageBySlugApi(page.slug);
      if (publicPage?.slug !== page.slug) {
        message.warning("Saved, but public CMS verification did not match.");
      }
    } catch {
      message.warning("Saved, but public CMS verification could not complete.");
    }
  };

  return {
    handleSubmit,
    previewSlug,
    isSubmitting: createCMS.isPending || updateCMS.isPending,
  };
}
