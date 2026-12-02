import api from "@/services/api";

export const getCMSPagesApi = async (params = {}) => {
  const res = await api.get("/cms", {
    params,
    skipToast: true,
  });

  return {
    pages: res?.data?.data?.data || [],

    meta: res?.data?.data || {},
  };
};

/*
METADATA DUPLICATE CHECK
Returns { metaTitle?, metaDescription? } each as { value, duplicate, count, pages }.
*/
export const checkCMSMetadataApi = async ({
  metaTitle,
  metaDescription,
  excludeId,
}) => {
  const res = await api.get("/cms/metadata/check", {
    params: {
      ...(metaTitle ? { metaTitle } : {}),
      ...(metaDescription ? { metaDescription } : {}),
      ...(excludeId ? { excludeId } : {}),
    },
    skipToast: true,
    skipLoader: true,
  });

  return res?.data?.data || {};
};

/*
REDIRECT HISTORY
Returns [{ fromPath, toPath, statusCode, createdAt, updatedAt }].
*/
export const getCMSRedirectsApi = async (id) => {
  const res = await api.get(`/cms/${id}/redirects`, {
    skipToast: true,
    skipLoader: true,
  });

  return res?.data?.data || [];
};

/*
GET SINGLE
*/
export const getCMSPageApi = async (id) => {
  const res = await api.get(`/cms/${id}`, {
    skipToast: true,
  });

  return res?.data?.data || null;
};

export const getCMSPageBySlugApi = async (slug) => {
  const res = await api.get(`/cms/page/${encodeURIComponent(slug)}`, {
    skipToast: true,
  });

  return res?.data?.data || null;
};

/*
CREATE
*/
export const createCMSPageApi = async (data) => {
  const res = await api.post("/cms", data);

  return res?.data;
};

/*
UPDATE
*/
export const updateCMSPageApi = async ({ id, data }) => {
  const res = await api.put(`/cms/${id}`, data);

  return res?.data;
};

/*
DELETE
*/
export const deleteCMSPageApi = async (id) => {
  const res = await api.delete(`/cms/${id}`);

  return res?.data;
};

/*
TEMPLATES
*/
export const getCMSTemplatesApi = async () => {
  const res = await api.get("/cms/templates", {
    skipToast: true,
  });

  return res?.data?.data || {};
};

/*
ENTITY HELPER
*/
export const getCMSByEntityApi = async ({ entityType, entityId }) => {
  const res = await api.get(`/cms/entity/${entityType}/${entityId}`, {
    skipToast: true,
  });

  return res?.data?.data || null;
};

export const previewSlugApi = async (payload) => {
  const { data } = await api.post("/cms/preview-slug", payload);
  return data.data;
};

/*
MEDIA
*/
export const uploadMediaApi = async (formData, { skipToast } = {}) => {
  const res = await api.post("/media/upload", formData, {
    skipToast,
  });

  return res?.data;
};

export const CMS_IMAGE_ACCEPT = "image/*,.webp";
const CMS_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export const getCMSImageFileError = (file) => {
  if (!file.type.startsWith("image/") && !/\.webp$/i.test(file.name)) {
    return "Only image files are allowed.";
  }
  if (file.size > CMS_IMAGE_MAX_BYTES) {
    return "Images must be 5 MB or smaller.";
  }
  return null;
};

export const uploadCMSImage = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", "cms");
  const response = await uploadMediaApi(formData, { skipToast: true });
  const url = response?.data?.url;
  if (!url) throw new Error("Image URL not found in upload response");
  return url;
};
