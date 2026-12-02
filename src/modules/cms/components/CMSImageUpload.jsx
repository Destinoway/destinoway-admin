"use client";

import { LoadingOutlined, PlusOutlined } from "@ant-design/icons";
import { App, Form, Image, Upload } from "antd";
import { useEffect, useRef, useState } from "react";
import {
  CMS_IMAGE_ACCEPT,
  getCMSImageFileError,
  uploadCMSImage,
} from "../api/cms.service";

export default function CMSImageUpload({ form, namePath, label = "Image" }) {
  const { message } = App.useApp();
  const [uploading, setUploading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const currentPath = useRef(namePath);
  const mounted = useRef(false);

  useEffect(() => {
    currentPath.current = namePath;
  }, [namePath]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleUpload = async (options) => {
    const { file, onSuccess, onError } = options;
    try {
      setUploading(true);
      const url = await uploadCMSImage(file);

      if (!mounted.current) return;
      form.setFieldValue(currentPath.current, url);
      message.success("Image uploaded");
      onSuccess("ok");
    } catch (err) {
      message.error(err?.response?.data?.message || "Upload failed");
      onError(err);
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    form.setFieldValue(namePath, null);
    message.success("Image removed");
    return true;
  };

  return (
    <Form.Item noStyle shouldUpdate>
      {() => {
        const image = form.getFieldValue(namePath);
        const fileList = image
          ? [
              {
                uid: "-1",
                name: "image",
                status: "done",
                url: encodeURI(image),
              },
            ]
          : [];

        return (
          <Form.Item label={label}>
            <Upload
              listType="picture-card"
              customRequest={handleUpload}
              fileList={fileList}
              maxCount={1}
              onRemove={handleRemove}
              accept={CMS_IMAGE_ACCEPT}
              disabled={uploading}
              beforeUpload={(file) => {
                const error = getCMSImageFileError(file);
                if (error) {
                  message.error(error);
                  return Upload.LIST_IGNORE;
                }
                return true;
              }}
              showUploadList={{
                showPreviewIcon: true,
                showRemoveIcon: true,
              }}
              onPreview={() => setPreviewOpen(true)}
            >
              <div>
                {uploading ? <LoadingOutlined /> : <PlusOutlined />}
                <div style={{ marginTop: 8 }}>
                  {uploading ? "Uploading" : image ? "Replace" : "Upload"}
                </div>
              </div>
            </Upload>

            {image && (
              <Image
                alt="Uploaded image preview"
                styles={{
                  root: {
                    display: "none",
                  },
                }}
                preview={{
                  open: previewOpen,
                  src: encodeURI(image),
                  onOpenChange: (open) => setPreviewOpen(open),
                }}
              />
            )}
          </Form.Item>
        );
      }}
    </Form.Item>
  );
}
