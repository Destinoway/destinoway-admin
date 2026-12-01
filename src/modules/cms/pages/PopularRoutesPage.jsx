"use client";

import { PlusOutlined, UploadOutlined } from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Form,
  Image,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Space,
  Switch,
  Table,
  Tag,
  Upload,
} from "antd";
import { useState } from "react";
import { usePermission } from "@/modules/shared/hooks/usePermission";
import { uploadMediaApi } from "../api/cms.service";
import BusStationAutocomplete from "../components/BusStationAutocomplete";
import {
  deletePopularRoute,
  getPopularRoutes,
  savePopularRoute,
} from "../api/popularRoutes.service";
import { prepareRouteImage } from "../utils/prepareRouteImage";

const queryKey = ["busPopularRoutes"];
const defaults = {
  from: "",
  to: "",
  imageUrl: "",
  sortOrder: 1,
  isActive: true,
};
const getId = (route) => route.id ?? route._id;
const errorMessage = (error, fallback) =>
  error?.response?.data?.message || fallback;
const requiredText = [{ required: true, whitespace: true }];
const invalidImageUrl = "Enter or upload a valid HTTP or HTTPS image URL";

function parseImageUrl(value) {
  const url = new URL(value?.trim());
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error(invalidImageUrl);
  }
  return url.href;
}

export default function PopularRoutesPage() {
  const { canRead, canCreate, canEdit, canDelete } = usePermission("cmsPages");
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [form] = Form.useForm();
  const [editor, setEditor] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [imageDimensions, setImageDimensions] = useState(null);
  const routes = useQuery({
    queryKey,
    queryFn: getPopularRoutes,
    enabled: canRead,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const save = useMutation({
    mutationFn: savePopularRoute,
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: deletePopularRoute,
    onSuccess: refresh,
  });
  const imageUrl = Form.useWatch("imageUrl", form);

  function openEditor(route) {
    const values = route
      ? Object.fromEntries(
          Object.keys(defaults).map((key) => [key, route[key]]),
        )
      : defaults;
    form.resetFields();
    form.setFieldsValue(values);
    setEditor({ id: route && getId(route), values });
  }

  async function submit(values) {
    const editing = editor.id != null;
    if (uploading || save.isPending || !(editing ? canEdit : canCreate)) return;

    const normalized = {
      ...values,
      from: values.from.trim(),
      to: values.to.trim(),
      imageUrl:
        values.imageUrl === editor.values.imageUrl
          ? values.imageUrl
          : parseImageUrl(values.imageUrl),
    };
    const fields = editing
      ? Object.fromEntries(
          Object.entries(normalized).filter(
            ([key, value]) => value !== editor.values[key],
          ),
        )
      : normalized;

    if (editing && Object.keys(fields).length === 0) {
      setEditor(null);
      return;
    }

    try {
      await save.mutateAsync({ id: editor.id, fields });
      message.success(editing ? "Route updated" : "Route added");
      setEditor(null);
    } catch (error) {
      message.error(errorMessage(error, "Could not save the route"));
    }
  }

  async function uploadImage({ file, onSuccess, onError }) {
    setUploading(true);
    try {
      const uploadFile = await prepareRouteImage(file).catch(() => {
        throw new Error(
          "Could not resize this image. Try a smaller JPG or PNG.",
        );
      });
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("folder", "cms");
      const response = await uploadMediaApi(formData, { skipToast: true });
      const url = response?.data?.url ?? response?.url;
      if (!url) throw new Error("Upload did not return an image URL");

      form.setFieldValue("imageUrl", parseImageUrl(url));
      onSuccess(response);
      message.success("Image uploaded");
    } catch (error) {
      onError(error);
      const fallback = error?.isAxiosError
        ? "Could not upload the image. Try a smaller image or try again."
        : error.message;
      message.error(
        error?.response?.status === 413
          ? "The server rejected the image size. Try a smaller image."
          : errorMessage(error, fallback),
      );
    } finally {
      setUploading(false);
    }
  }

  async function confirmDelete(route) {
    try {
      await remove.mutateAsync(getId(route));
      message.success("Route deleted");
    } catch (error) {
      message.error(errorMessage(error, "Could not delete the route"));
      throw error;
    }
  }

  const columns = [
    {
      title: "Image",
      dataIndex: "imageUrl",
      render: (url) =>
        url ? (
          <Image
            src={url}
            alt="Route image"
            width={80}
            height={48}
            style={{ objectFit: "cover" }}
          />
        ) : (
          "—"
        ),
    },
    { title: "From", dataIndex: "from" },
    { title: "To", dataIndex: "to" },
    {
      title: "Sort order",
      dataIndex: "sortOrder",
      defaultSortOrder: "ascend",
      sorter: (a, b) => a.sortOrder - b.sortOrder,
    },
    {
      title: "Status",
      dataIndex: "isActive",
      render: (active) => (
        <Tag color={active ? "green" : "default"}>
          {active ? "Active" : "Inactive"}
        </Tag>
      ),
    },
  ];

  if (canEdit || canDelete) {
    columns.push({
      title: "Actions",
      key: "actions",
      render: (_, route) => (
        <Space>
          {canEdit && <Button onClick={() => openEditor(route)}>Edit</Button>}
          {canDelete && (
            <Popconfirm
              title="Delete this route?"
              description={`${route.from} to ${route.to}`}
              okText="Delete"
              okButtonProps={{ danger: true }}
              onConfirm={() => confirmDelete(route)}
            >
              <Button danger disabled={remove.isPending}>
                Delete
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    });
  }

  return (
    <Card
      title="Popular Routes"
      extra={
        canRead &&
        canCreate && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => openEditor()}
          >
            Add Route
          </Button>
        )
      }
    >
      {!canRead ? (
        <Empty description="No permission to view popular routes" />
      ) : routes.isError ? (
        <Alert
          type="error"
          title={errorMessage(
            routes.error,
            routes.error.message || "Could not load popular routes",
          )}
          action={
            <Button
              onClick={() => routes.refetch()}
              loading={routes.isFetching}
            >
              Retry
            </Button>
          }
        />
      ) : (
        <Table
          columns={columns}
          dataSource={routes.data ?? []}
          rowKey={getId}
          loading={routes.isLoading}
          locale={{ emptyText: "No popular routes yet" }}
          scroll={{ x: 640 }}
        />
      )}
      <Modal
        forceRender
        open={Boolean(editor)}
        title={editor?.id == null ? "Add Route" : "Edit Route"}
        okText="Save"
        confirmLoading={save.isPending}
        okButtonProps={{ disabled: uploading }}
        cancelButtonProps={{ disabled: uploading || save.isPending }}
        onCancel={() => {
          if (!uploading && !save.isPending) setEditor(null);
        }}
        onOk={() => form.submit()}
      >
        <Form
          form={form}
          layout="vertical"
          disabled={save.isPending}
          onFinish={submit}
        >
          <Form.Item name="from" label="From" rules={requiredText}>
            <BusStationAutocomplete type="from" active={Boolean(editor)} />
          </Form.Item>
          <Form.Item name="to" label="To" rules={requiredText}>
            <BusStationAutocomplete type="to" active={Boolean(editor)} />
          </Form.Item>
          <Form.Item
            label="Image"
            required
            extra="Recommended 960 × 640 px (3:2 landscape). Keep important content away from the edges because the card may crop the image."
          >
            <Space orientation="vertical">
              {imageUrl && (
                <Space orientation="vertical" size={4}>
                  <Image
                    key={imageUrl}
                    src={imageUrl}
                    alt="Route image preview"
                    width={160}
                    onLoad={({ currentTarget }) => {
                      const { naturalWidth, naturalHeight } = currentTarget;
                      setImageDimensions({
                        url: imageUrl,
                        width: naturalWidth,
                        height: naturalHeight,
                      });
                    }}
                  />
                  {imageDimensions?.url === imageUrl && (
                    <span>
                      {imageDimensions.width} × {imageDimensions.height} px
                    </span>
                  )}
                </Space>
              )}
              <Form.Item
                name="imageUrl"
                noStyle
                rules={[
                  {
                    required: true,
                    async validator(_, value) {
                      try {
                        parseImageUrl(value);
                      } catch {
                        throw new Error(invalidImageUrl);
                      }
                    },
                  },
                ]}
              >
                <Input
                  aria-label="Image URL"
                  placeholder="https://"
                  disabled={uploading}
                />
              </Form.Item>
              <Upload
                accept="image/*"
                customRequest={uploadImage}
                showUploadList={false}
                disabled={uploading || save.isPending}
              >
                <Button icon={<UploadOutlined />} loading={uploading}>
                  Upload Image
                </Button>
              </Upload>
            </Space>
          </Form.Item>
          <Form.Item
            name="sortOrder"
            label="Sort order"
            rules={[{ required: true, type: "integer" }]}
          >
            <InputNumber precision={0} />
          </Form.Item>
          <Form.Item name="isActive" label="Active" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
