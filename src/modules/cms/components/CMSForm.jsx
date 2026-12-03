"use client";

import { useMasterData } from "@/modules/master-data/hooks/useMasterData";
import { MASTER_DATA_TYPES } from "@/modules/master-data/constants/masterData.constants";
import { usePermission } from "@/modules/shared/hooks/usePermission";
import { CopyOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Form,
  Input,
  Row,
  Select,
  Space,
  Switch,
  Tooltip,
  theme,
} from "antd";
import Text from "antd/es/typography/Text";
import { debounce } from "lodash";
import { useEffect, useMemo } from "react";
import { useDebounce } from "use-debounce";
import { getCMSPageBySlugApi } from "../api/cms.service";
import useCMSForm from "../hooks/useCMSForm";
import {
  buildFrontendUrl,
  slugify,
} from "../utils/cmsUrl";
import ImageUpload from "./../../shared/imageUpload/ImageUpload"; // apne path ke hisab se
import CMSBlocksBuilder from "./CMSBlocksBuilder";
import { openWebsiteDraftPreview } from "../utils/openWebsiteDraftPreview";
import CMSRedirectHistory from "./CMSRedirectHistory";
import CMSSeoFields from "./CMSSeoFields";
import CMSCitySelector from "./entity-selector/CMSCitySelector";
import CMSHotelSelector from "./entity-selector/CMSHotelSelector";

export default function CMSForm({ id }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const entityType = Form.useWatch("entityType", form);
  const categoryId = Form.useWatch("categoryId", form);
  const { canRead: canReadMasterData, isAdmin: isMasterDataAdmin } =
    usePermission("destination");
  const {
    masterData,
    isLoading: categoriesLoading,
    isError: categoriesFailed,
  } = useMasterData(
    {
      type: MASTER_DATA_TYPES.BLOG_CATEGORIES,
    },
    entityType === "blog",
  );
  const blogCategories = masterData
    .filter((item) => item._id && (item.isActive !== false || item._id === categoryId))
    .map((item) => ({
      label: item.isActive === false ? `${item.placeName} (inactive)` : item.placeName,
      value: item._id,
      disabled: item.isActive === false,
    }));

  const title = Form.useWatch("title", form);
  const slug = Form.useWatch("slug", form);
  const citySlug = Form.useWatch(["data", "citySlug"], form);
  const [debouncedSlug] = useDebounce(slugify(slug || ""), 500);
  const hotelMeta = Form.useWatch(["data", "hotelMeta"], form);
  const cityMeta = Form.useWatch("cityMeta", form);

  const { canCreate, canEdit, isAdmin } = usePermission("cmsPages");

  const canSubmit = id ? canEdit || isAdmin : canCreate || isAdmin;

  const { handleSubmit, isSubmitting, previewSlug } = useCMSForm({
    id,
    form,
  });

  const showEntityId = entityType === "hotelCity" || entityType === "hotel";

  const {
    token: { colorBgContainer, colorBorderSecondary, colorTextSecondary },
  } = theme.useToken();

  const debouncedPreview = useMemo(
    () => debounce(previewSlug, 500),
    [previewSlug],
  );

  useEffect(() => {
    if (id) return;

    debouncedPreview();
    return () => debouncedPreview.cancel();
  }, [entityType, title, cityMeta, hotelMeta, slug, citySlug, id, debouncedPreview]);

  const slugQuery = useQuery({
    queryKey: ["cmsSlugCheck", debouncedSlug],
    queryFn: async () => {
      try {
        return await getCMSPageBySlugApi(debouncedSlug);
      } catch (error) {
        if (error?.response?.status === 404) return null;
        throw error;
      }
    },
    enabled: Boolean(debouncedSlug),
    retry: false,
  });
  const existingSlugId = slugQuery.data?._id || slugQuery.data?.id;
  const duplicateSlug = Boolean(slugQuery.data && existingSlugId !== id);
  const slugCheckFailed = slugQuery.isError;

  /*
    PREVIEW
  */
  const handlePreview = () => {
    const values = form.getFieldsValue(true);

    if (!values.savedIsPublished || !values.isPublished) {
      openWebsiteDraftPreview(() => ({
        title: values.title,
        slug: slugify(values.slug || values.title),
        entityType: values.entityType,
        entityId: values.entityId,
        data: { ...values.data, cityMeta: values.cityMeta || values.data?.cityMeta },
      })).catch((error) => message.error(error.message));
      return;
    }

    if (!values.url) {
      message.warning("Preview URL not found");
      return;
    }

    window.open(
      buildFrontendUrl(values.url, { preview: true }),
      "_blank",
      "noopener,noreferrer",
    );
  };

  const url = Form.useWatch("url", form);
  // Keeps trailing "-" while typing; full normalization happens on blur/submit.
  const handleSlugChange = (event) => {
    const typedSlug = event.target.value
      .toLowerCase()
      .replace(/[\s_]+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
      .replace(/-+/g, "-")
      .replace(/^-/, "");

    form.setFieldValue("slug", typedSlug);
  };

  const handleSlugBlur = () => {
    const finalSlug = slugify(form.getFieldValue("slug") || "");
    form.setFieldValue("slug", finalSlug);
  };

  const handleCopySlug = async () => {
    if (!url) return;

    await navigator.clipboard.writeText(buildFrontendUrl(url));

    message.success("URL copied successfully");
  };

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSubmit}
      initialValues={{
        isPublished: true,
        entityType: "static",
      }}
    >
      <Row gutter={[24, 24]}>
        {/* LEFT */}

        <Col xs={24} lg={16}>
          <Card
            variant={false}
            style={{
              borderRadius: 5,
              background: colorBgContainer,
            }}
          >
            {/* HEADER */}
            <div
              style={{
                marginBottom: 24,
                paddingBottom: 16,
                borderBottom: `1px solid ${colorBorderSecondary}`,
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontSize: 20,
                  fontWeight: 700,
                }}
              >
                Page Information
              </h2>
            </div>

            <Form.Item
              name="entityType"
              label={<span className="font-bold">entity Type</span>}
              rules={[{ required: true }]}
            >
              <Select
                size="large"
                options={[
                  {
                    value: "static",
                    label: "Static Page",
                  },
                  {
                    value: "hotelCity",
                    label: "City Pages",
                  },
                  {
                    value: "hotelListing",
                    label: "Hotel Area / Category",
                  },
                  {
                    value: "hotel",
                    label: "Hotel Pages",
                  },
                  {
                    value: "blog",
                    label: "Blogs",
                  },
                ]}
              />
            </Form.Item>

            <Text type="secondary">
              Select what kind of page you want to create.
            </Text>

            <Row gutter={16} className="mt-4">
              {entityType === "blog" && (
                <Col xs={24} md={24}>
                  <Form.Item
                    name="categoryId"
                    label={
                      <span className="font-bold">Select Blog Category</span>
                    }
                    extra={
                      !categoriesLoading && !categoriesFailed && (
                        <Space wrap>
                          {blogCategories.length === 1 && "Only one blog category is available."}
                          {(canReadMasterData || isMasterDataAdmin) && (
                            <a href="/dashboard/master-data" target="_blank" rel="noopener noreferrer">
                              Manage in Master Data
                            </a>
                          )}
                        </Space>
                      )
                    }
                    rules={[
                      {
                        required: true,
                        message: "Please select a blog category",
                      },
                    ]}
                  >
                    <Select
                      size="large"
                      placeholder="Select Blog Category"
                      allowClear
                      showSearch={{ optionFilterProp: "label" }}
                      loading={categoriesLoading}
                      notFoundContent={
                        categoriesFailed ? "Could not load blog categories" : "No matching blog categories"
                      }
                      options={blogCategories}
                    />
                  </Form.Item>
                </Col>
              )}

              <Col xs={24} md={12}>
                <Form.Item
                  name="title"
                  label={<span className="font-bold">Page Title</span>}
                  rules={[{ required: true }]}
                >
                  <Input placeholder="Enter page title" size="large" />
                </Form.Item>
              </Col>

              <Col xs={24} md={6}>
                <Form.Item
                  name="slug"
                  label={<span className="font-bold">Slug</span>}
                  validateStatus={duplicateSlug ? "warning" : undefined}
                  help={
                    duplicateSlug
                      ? "This slug already exists. Change it before saving."
                      : undefined
                  }
                >
                  <Input
                    size="large"
                    onChange={handleSlugChange}
                    onBlur={handleSlugBlur}
                    placeholder="Auto generated"
                  />
                </Form.Item>
                {slugCheckFailed && (
                  <Alert
                    type="error"
                    showIcon
                    title="Slug availability could not be checked."
                  />
                )}
              </Col>

              <Col xs={24} md={6}>
                <Form.Item
                  label={<span className="font-bold">Public URL</span>}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                    }}
                  >
                    <Input
                      size="large"
                      value={url}
                      disabled
                      placeholder="Auto generated"
                      style={{
                        flex: 1,
                      }}
                    />

                    <Tooltip title="Copy URL">
                      <Button
                        icon={<CopyOutlined />}
                        onClick={handleCopySlug}
                        disabled={!url}
                      />
                    </Tooltip>
                  </div>
                </Form.Item>

                <Form.Item name="url" hidden>
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            {entityType === "hotelListing" && (
              <Form.Item
                name={["data", "citySlug"]}
                label="City slug"
                rules={[{ required: true, message: "Enter a city slug" }]}
              >
                <Input placeholder="jaipur" />
              </Form.Item>
            )}

            {id && <CMSRedirectHistory id={id} />}

            {entityType === "hotelCity" && (
              <CMSCitySelector form={form} entityType={entityType} />
            )}

            {entityType === "hotel" && (
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <CMSCitySelector form={form} entityType={entityType} />
                </Col>

                <Col xs={24} md={12}>
                  <CMSHotelSelector form={form} />
                </Col>
              </Row>
            )}

            {entityType === "blog" && (
              <>
                <Form.Item
                  name="description"
                  label={<span className="font-bold">Description</span>}
                  rules={[
                    {
                      required: true,
                      message: "Please enter description",
                    },
                  ]}
                >
                  <Input.TextArea
                    rows={4}
                    placeholder="Enter short description"
                    showCount
                    maxLength={500}
                  />
                </Form.Item>

                <Form.Item
                  name={["blogMeta", "featuredImage"]}
                  label={<span className="font-bold">Featured Image</span>}
                  rules={[
                    {
                      required: true,
                      message: "Please upload featured image",
                    },
                  ]}
                >
                  <ImageUpload />
                </Form.Item>
                <Form.Item
                  name="featuredImageAlt"
                  label={<span className="font-bold">Featured Image ALT</span>}
                  rules={[
                    {
                      max: 500,
                      message: "ALT text must be at most 500 characters",
                    },
                  ]}
                >
                  <Input
                    placeholder="Describe the featured image"
                    showCount
                    maxLength={500}
                  />
                </Form.Item>
              </>
            )}

            {showEntityId && (
              <>
                <Form.Item name="entityId" hidden>
                  <Input />
                </Form.Item>

                <Form.Item name="cityMeta" hidden>
                  <Input />
                </Form.Item>
              </>
            )}
          </Card>

          <div
            style={{
              marginTop: 20,
            }}
          >
            <CMSBlocksBuilder form={form} />
          </div>
        </Col>

        {/* RIGHT */}

        <Col xs={24} lg={8}>
          <div
            style={{
              position: "sticky",
              top: 20,
            }}
          >
            <Card
              title="SEO Settings"
              variant={false}
              style={{
                borderRadius: 5,
                background: colorBgContainer,
                boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
              }}
            >
              <CMSSeoFields form={form} id={id} />

              <Form.Item
                name="isPublished"
                label={<span className="font-bold">Published</span>}
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>

              <Space
                orientation="vertical"
                style={{
                  width: "100%",
                }}
              >
                <Button
                  block
                  size="large"
                  onClick={handlePreview}
                  disabled={Boolean(id) && !title}
                >
                  Preview
                </Button>

                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  size="large"
                  loading={isSubmitting}
                  disabled={!canSubmit}
                >
                  {id ? "Update Page" : "Publish Page"}
                </Button>
              </Space>
            </Card>
          </div>
        </Col>
      </Row>
    </Form>
  );
}
