"use client";

import { PercentageOutlined } from "@ant-design/icons";
import dayjs from "dayjs";

import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Form,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Typography,
} from "antd";

import { useEffect, useState } from "react";
import { LEVEL_OPTIONS } from "../data/MarkupsData";
import { useBusMarkup, useMarkups } from "../hooks/useMarkups";
import LevelFields from "./LevelFields";
import ServiceTaxFields from "./ServiceTaxFields";
const { Text, Title } = Typography;

export default function MarkupFormModal({
  open,
  initialLevel,
  canCreate,
  canReadBusMarkup,
  canSaveBusMarkup,
  onTaxSaved,
  setOpen,
  editData,
  isTaxEdit,
  setEditData,
  setIsTaxEdit,
}) {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [taxSaveError, setTaxSaveError] = useState("");
  const level = Form.useWatch("level", form);
  const markupType = Form.useWatch("markupType", form);
  const busMarkupType = Form.useWatch("busMarkupType", form);
  const isBusMarkup = level === "busMarkup";
  const { settings: busSettings, save: saveBusSettings } = useBusMarkup(open && isBusMarkup && canReadBusMarkup);
  const savedBusMarkup = busSettings.data;
  const hasBothBusMarkups = savedBusMarkup?.flatMarkup > 0 && savedBusMarkup?.markupPercent > 0;
  const busFieldsDisabled = !canSaveBusMarkup || !busSettings.isSuccess ||
    busSettings.isFetching || saveBusSettings.isPending;
  const { createMarkup, updateMarkup, createTax, updateTax } = useMarkups();

  const handleClose = () => {
    saveBusSettings.reset();
    setTaxSaveError("");
    form.resetFields();
    setEditData(null);
    setIsTaxEdit(false);

    setOpen(false);
  };

  useEffect(() => {
    if (!open || !isBusMarkup || !savedBusMarkup || busSettings.isFetching) return;
    const { flatMarkup, markupPercent } = savedBusMarkup;
    let type;
    if (flatMarkup > 0 && markupPercent === 0) type = "fixed";
    if (markupPercent > 0 && flatMarkup === 0) type = "percentage";
    form.setFieldsValue({
      busMarkupType: type,
      busMarkupValue: type === "fixed" ? flatMarkup : type === "percentage" ? markupPercent : undefined,
    });
  }, [open, isBusMarkup, savedBusMarkup, busSettings.isFetching, form]);

  // ================= EDIT =================

  useEffect(() => {
    if (open && editData) {
      // ================= TAX EDIT =================

      if (isTaxEdit) {
        console.log("isTaxEdit", isTaxEdit);
        console.log("editData", editData);
        console.log("Flat Tax Value:", editData?.taxValue);
        form.setFieldsValue({
          level: "serviceTax",
          countryCode: editData?.countryCode,
          serviceType: editData?.serviceType ?? "hotel",
          ruleType: editData?.ruleType,
          taxType: editData?.taxType,

          ...(editData?.ruleType === "flat"
            ? {
                taxValue: editData?.taxValue,
              }
            : {
                slabs:
                  editData?.slabs?.map((item) => ({
                    minAmount: item?.minAmount,
                    taxValue: item?.taxValue,
                  })) || [],
              }),
        });

        return;
      }
      form.setFieldsValue({
        level: editData?.level,
        countryCode: editData?.countryCode,
        stateName: editData?.stateName,
        cityData: editData?.cityId
          ? {
              label: editData?.cityName,
              value: JSON.stringify({
                cityId: editData?.cityId,
                cityName: editData?.cityName,
              }),
            }
          : undefined,
        hotelData: editData?.hotelId
          ? {
              label: editData?.hotelName,
              value: JSON.stringify({
                hotelId: editData?.hotelId,
                hotelName: editData?.hotelName,
              }),
            }
          : undefined,

        addDateRange: !!editData?.startDate && !!editData?.endDate,
        dateRange:
          editData?.startDate && editData?.endDate
            ? [dayjs(editData?.startDate), dayjs(editData?.endDate)]
            : undefined,
        markupType: editData?.markupType,
        markupValue: editData?.markupValue,
        serviceChargeValue: editData?.serviceChargeValue,
      });
    } else {
      form.resetFields();
      if (open) form.setFieldValue("level", initialLevel);
    }
  }, [editData, open, form, initialLevel, isTaxEdit]);

  // ================= SUBMIT =================

  const onFinish = async (values) => {
    if (values.level === "busMarkup") {
      if (busFieldsDisabled) return;
      const { busMarkupType: type, busMarkupValue: value } = values;
      try {
        await saveBusSettings.mutateAsync({
          flatMarkup: type === "fixed" ? value : 0,
          markupPercent: type === "percentage" ? value : 0,
        });
        message.success("Bus markup saved");
        handleClose();
      } catch {
        // Keep the form open so the admin can review the error and retry.
      }
      return;
    }
    console.log("values", values);
    // ================= SERVICE TAX =================

    if (values.level === "serviceTax") {
      const payload = {
        countryCode: values.countryCode,
        ruleType: values.ruleType,
        taxType: values.taxType,
        serviceType: values.serviceType,
        isActive: editData?.isActive ?? true,
      };

      if (values.ruleType === "flat") {
        payload.taxValue = values.taxValue;
      } else {
        payload.slabs = values.slabs;
      }

      // ================= UPDATE =================

      setTaxSaveError("");
      try {
        const result = isTaxEdit
          ? await updateTax.mutateAsync({ id: editData._id, data: payload })
          : await createTax.mutateAsync(payload);
        if (result?.success === false) {
          setTaxSaveError(result.message || "Unable to save the service tax rule.");
          return;
        }
      } catch (error) {
        setTaxSaveError(
          error.response?.data?.message || error.message ||
            "Unable to save the service tax rule.",
        );
        return;
      }

      form.resetFields();
      setOpen(false);
      if (!isTaxEdit) onTaxSaved();

      return;
    }

    // ================= MARKUP =================
    // CITY

    if (values?.cityData) {
      const parsedCity = JSON.parse(values.cityData.value);
      values.cityId = parsedCity?.cityId;
      values.cityName = parsedCity?.cityName;
      delete values.cityData;
    }

    // HOTEL

    if (values?.hotelData) {
      const parsedHotel = JSON.parse(values.hotelData.value);
      values.hotelId = parsedHotel?.hotelId;
      values.hotelName = parsedHotel?.hotelName;
      delete values.hotelData;
    }
    if (values?.dateRange) {
      values.startDate = values.dateRange[0]?.toISOString();
      values.endDate = values.dateRange[1]?.toISOString();
      delete values.dateRange;
    }

    if (!values?.addDateRange) {
      values.startDate = null;
      values.endDate = null;
    }

    // UPDATE

    if (editData?._id) {
      await updateMarkup.mutateAsync({
        id: editData?._id,
        data: values,
      });
    }

    // CREATE
    else {
      await createMarkup.mutateAsync(values);
    }
    form.resetFields();
    setOpen(false);
  };

  return (
    <Modal
      open={open}
      footer={null}
      centered
      width={760}
      destroyOnHidden
      onCancel={saveBusSettings.isPending ? undefined : handleClose}
      styles={{
        body: {
          paddingTop: 10,
        },
      }}
      title={
        <div>
          <Title
            level={4}
            style={{
              marginBottom: 0,
              fontSize: 18,
            }}
          >
            {isBusMarkup
              ? "Create Bus Markup"
              : level === "serviceTax"
              ? editData
                ? "Edit Service Tax"
                : "Create Service Tax"
              : editData
                ? "Edit Markup"
                : "Create Markup"}
          </Title>
          <Text type="secondary">
            {level === "serviceTax"
              ? "Configure service tax rules"
              : "Configure pricing rules"}
          </Text>
        </div>
      }
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ serviceType: "hotel" }}
        onFinish={onFinish}
      >
        {/* ================= LEVEL ================= */}

        <div
          style={{
            marginBottom: 18,
          }}
        >
          <Text
            strong
            style={{
              display: "block",
              marginBottom: 10,
            }}
          >
            Select Scope
          </Text>

          <Form.Item
            name="level"
            style={{
              marginBottom: 0,
            }}
            rules={[
              {
                required: true,
                message: "Please select level",
              },
            ]}
          >
            <Row gutter={[10, 10]}>
              {LEVEL_OPTIONS.filter(({ value }) =>
                value === "busMarkup" ? !editData && canReadBusMarkup : Boolean(editData || canCreate),
              ).map((item) => {
                const active = level === item?.value;

                return (
                  <Col xs={12} sm={8} md={4} key={item?.value}>
                    <Card
                      hoverable
                      size="small"
                      onClick={() => {
                        if (!saveBusSettings.isPending) form.setFieldValue("level", item.value);
                      }}
                      styles={{
                        body: {
                          padding: 10,
                        },
                      }}
                      style={{
                        textAlign: "center",
                        cursor: "pointer",
                        border: active
                          ? `1.5px solid ${item.color}`
                          : undefined,

                        background: active ? `${item.color}10` : undefined,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 2,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 18,
                            color: item.color,
                          }}
                        >
                          {item.icon}
                        </div>

                        <Text
                          style={{
                            fontSize: 12,
                          }}
                          strong
                        >
                          {item.label}
                        </Text>
                      </div>
                    </Card>
                  </Col>
                );
              })}
            </Row>
          </Form.Item>
        </div>

        {/* ================= LOCATION ================= */}

        {["country", "state", "city", "hotel"]?.includes(level) && (
          <div
            style={{
              marginBottom: 18,
            }}
          >
            <Text
              strong
              style={{
                display: "block",
                marginBottom: 12,
              }}
            >
              Location Details
            </Text>

            <LevelFields level={level} />
          </div>
        )}
        {level === "serviceTax" && (
          <div
            style={{
              marginBottom: 18,
            }}
          >
            <Text
              strong
              style={{
                display: "block",
                marginBottom: 12,
              }}
            >
              Service Tax Configuration
            </Text>

            <ServiceTaxFields />
          </div>
        )}

        {/* ================= MARKUP CONFIG ================= */}

        {isBusMarkup && (
          <>
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item
                  label="Markup Type"
                  name="busMarkupType"
                  preserve={false}
                  rules={[{ required: true, message: "Please select markup type" }]}
                >
                  <Select
                    size="large"
                    placeholder="Select Type"
                    disabled={busFieldsDisabled}
                    onChange={(type) => {
                      const savedValue = type === "fixed" ? savedBusMarkup?.flatMarkup : savedBusMarkup?.markupPercent;
                      form.setFieldValue("busMarkupValue", savedValue || undefined);
                    }}
                    options={[
                      { label: "Fixed", value: "fixed" },
                      { label: "Percentage", value: "percentage" },
                    ]}
                  />
                </Form.Item>
              </Col>
              {busMarkupType && (
                <Col xs={24} md={12}>
                  <Form.Item
                    label={busMarkupType === "fixed" ? "Fixed markup (₹ per seat)" : "Percentage markup (%)"}
                    name="busMarkupValue"
                    preserve={false}
                    rules={[
                      { required: true, message: "Please enter markup value" },
                      {
                        validator: (_, value) => value == null ||
                          (value >= 0 && Number.isSafeInteger(Math.round(value * 100)) &&
                            value === Math.round(value * 100) / 100)
                          ? Promise.resolve()
                          : Promise.reject(new Error("Enter a non-negative value with up to two decimal places.")),
                      },
                    ]}
                  >
                    <InputNumber size="large" min={0} disabled={busFieldsDisabled} style={{ width: "100%" }} />
                  </Form.Item>
                </Col>
              )}
            </Row>
            {busSettings.isFetching && <Text type="secondary">Loading saved bus markup…</Text>}
            {busSettings.isError && (
              <Alert
                type="error"
                showIcon
                title={busSettings.error?.response?.data?.message || busSettings.error.message}
                action={<Button size="small" onClick={() => busSettings.refetch()}>Retry</Button>}
              />
            )}
            {hasBothBusMarkups && (
              <Alert
                type="info"
                title={`Saved markup is ₹${savedBusMarkup.flatMarkup} per seat plus ${savedBusMarkup.markupPercent}%. Select which type to keep before saving.`}
              />
            )}
            {!canSaveBusMarkup && <Text type="secondary">Updating Bus Markup requires Markups update permission.</Text>}
            {saveBusSettings.isError && (
              <Alert type="error" showIcon title={saveBusSettings.error?.response?.data?.message || saveBusSettings.error.message} />
            )}
          </>
        )}

        {level !== "serviceTax" && !isBusMarkup && (
          <div
            style={{
              marginBottom: 18,
            }}
          >
            <Text
              strong
              style={{
                display: "block",
                marginBottom: 12,
              }}
            >
              Pricing Configuration
            </Text>

            <Row gutter={16}>
              {/* TYPE */}

              <Col xs={24} md={8}>
                <Form.Item
                  label="Markup Type"
                  name="markupType"
                  rules={[
                    {
                      required: true,
                    },
                  ]}
                >
                  <Select
                    size="large"
                    placeholder="Select Type"
                    options={[
                      {
                        label: "Percentage",
                        value: "percentage",
                      },
                      {
                        label: "Fixed",
                        value: "fixed",
                      },
                    ]}
                  />
                </Form.Item>
              </Col>

              {/* MARKUP VALUE */}

              <Col xs={24} md={8}>
                <Form.Item label="Markup Value" required>
                  <Space.Compact
                    style={{
                      width: "100%",
                    }}
                  >
                    <Form.Item
                      name="markupValue"
                      noStyle
                      rules={[
                        {
                          required: true,
                          message: "Please enter markup value",
                        },
                      ]}
                    >
                      <InputNumber
                        size="large"
                        min={0}
                        style={{
                          width: "100%",
                        }}
                        placeholder="Enter markup"
                      />
                    </Form.Item>

                    <Button size="large" disabled>
                      {markupType === "percentage" ? "%" : "₹"}
                    </Button>
                  </Space.Compact>
                </Form.Item>
              </Col>

              {/* SERVICE CHARGE */}

              <Col xs={24} md={8}>
                <Form.Item label="Service Charge Value" required>
                  <Space.Compact
                    style={{
                      width: "100%",
                    }}
                  >
                    <Form.Item
                      name="serviceChargeValue"
                      noStyle
                      rules={[
                        {
                          required: true,
                          message: "Please enter service charge",
                        },
                      ]}
                    >
                      <InputNumber
                        size="large"
                        min={0}
                        style={{
                          width: "100%",
                        }}
                        placeholder="Enter service charge"
                      />
                    </Form.Item>

                    <Button size="large" disabled>
                      {markupType === "percentage" ? "%" : "₹"}
                    </Button>
                  </Space.Compact>
                </Form.Item>
              </Col>
            </Row>
          </div>
        )}

        {level === "serviceTax" && taxSaveError && (
          <Alert type="error" showIcon title={taxSaveError} style={{ marginBottom: 16 }} />
        )}

        {/* ================= ACTIONS ================= */}

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",

            gap: 10,
          }}
        >
          <Button onClick={handleClose} disabled={saveBusSettings.isPending}>Cancel</Button>

          <Button
            type="primary"
            htmlType="submit"
            disabled={isBusMarkup && busFieldsDisabled}
            icon={<PercentageOutlined />}
            loading={
              createMarkup.isPending ||
              updateMarkup.isPending ||
              createTax.isPending ||
              updateTax.isPending ||
              saveBusSettings.isPending
            }
          >
            {isBusMarkup
              ? "Save"
              : level === "serviceTax"
              ? editData
                ? "Update Tax"
                : "Create Tax"
              : editData
                ? "Update"
                : "Create"}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
