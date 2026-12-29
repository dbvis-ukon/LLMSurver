import { Button, Dropdown, Input } from "@heroui/react";
import { useState } from "react";
import {
  FaCirclePlus,
  FaCircleMinus,
  FaFloppyDisk,
  FaFileCirclePlus,
  FaRegTrashCan
} from "react-icons/fa6";
import * as Types from "Types";

import { Dialog, Tip } from "@components/ui";

import { setModelToDB, getParametersFromDB, deleteModelFromDB } from "../../helpers/db";

interface Props {
  onClose: () => void;
  showModal: boolean;
  models: Types.Model[];
  getModels: () => void;
}

export default function Setup({
  onClose,
  showModal,
  models,
  getModels,
}: Props) {
  const [parameters, setParameters] = useState<
    { name: string; value: string }[]
  >([]);
  // Empty model in case model has to be added instead of modified
  const none: Types.Model = {
    model_id: -1,
    host: "",
    name: "Add Model...",
    key: "",
  };
  const [selected, setSelected] = useState<Types.Model>(none);
  const [newModel, setNewModel] = useState("");

  async function getParameters(key: number) {
    try {
      const parameters = await getParametersFromDB(key);
      setParameters(parameters);
    } catch (error) {
      console.error(error);
    }
  }

  // If preexisting model has to be modified, displays information currently in database
  async function handleSwitch(key: number) {
    setSelected(
      [none, ...models].find((model) => model.model_id === key) || none
    );
    if (key > 0) {
      getParameters(key);
    } else {
      setNewModel("");
      setParameters([]);
    }
  }

  async function handleSubmit() {
    // If a model is currently selected, that model is modified
    const edit = selected.model_id > 0;

    const currentModel = { ...selected as Types.Model };
    currentModel.name =  edit ? selected.name : newModel;

    try {

        const model = await setModelToDB({
          model: currentModel,
          parameters: parameters,
          edit: edit,
        });
      
        getModels();
        getParameters(model.model_id);
        if (!edit)
          setSelected((prev) => ({
            ...prev,
            model_id: model.model_id,
            name: model.name,
          }));
    } catch (error) {
      console.error(error);
    }
  }

  async function handleDelete() {
    // If a model is currently selected, that model is modified
    if (!(selected.model_id > 0))
      throw Error('non existing model to be deleted')

    try {
        await deleteModelFromDB(selected.model_id)
        getModels();
        getParameters(-1);
        setSelected((prev) => ({
            ...prev,
            model_id: none.model_id,
            name: none.name,
            host: none.host,
            key: none.key
          }));
    } catch (error) {
      console.error(error);
    }
  }

  const isExisting = selected.model_id > 0;
  const isIncomplete =
    selected.host.length === 0 ||
    (isExisting ? selected.name : newModel).length === 0;

  return (
    <Dialog
      className="w-[64rem]"
      isOpen={showModal}
      onClose={onClose}
      title={
        <>
          <span style={{marginRight: '0.5em'}}>Select a model: </span>
          <Dropdown>
            <Button variant="tertiary">{selected.model_id == -1 ? 'New unnamed model' : selected.name}</Button>
            <Dropdown.Popover>
              <Dropdown.Menu
                aria-label="models"
                onAction={(key) => handleSwitch(Number(key))}
              >
                {[none, ...models].map((model) => (
                  <Dropdown.Item key={model.model_id} id={model.model_id} textValue={model.name}>
                    {model.name}
                  </Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
        </>
      }
    >
      <div className="flex flex-col gap-3 pt-2">
        <Input
          aria-label="Host"
          placeholder="Host"
          fullWidth
          variant="secondary"
          value={selected.host}
          onChange={(e) =>
            setSelected((prev) => ({ ...prev, host: e.target.value }))
          }
        />
        <Tip
          wrap
          isDisabled={!isExisting}
          content="Can't change model name, create new model"
        >
          <Input
            aria-label="Model"
            placeholder="Model"
            fullWidth
            variant="secondary"
            disabled={isExisting}
            value={isExisting ? selected.name : newModel}
            onChange={(e) => setNewModel(e.target.value)}
          />
        </Tip>
        <Input
          aria-label="Key"
          placeholder="Key"
          fullWidth
          variant="secondary"
          value={selected.key}
          onChange={(e) =>
            setSelected((prev) => ({ ...prev, key: e.target.value }))
          }
        />
        {parameters.map((para, i) => (
          <div key={i} className="flex w-full gap-px">
            <Input
              aria-label="Parameter"
              className="rounded-r-none"
              placeholder="Parameter"
              fullWidth
              variant="secondary"
              value={para.name}
              onChange={(e) =>
                setParameters((prev) =>
                  prev.map((p, index) =>
                    index === i ? { ...p, name: e.target.value } : p
                  )
                )
              }
            />
            <Input
              aria-label="Value"
              className="rounded-l-none"
              placeholder="Value"
              fullWidth
              variant="secondary"
              value={para.value}
              onChange={(e) =>
                setParameters((prev) =>
                  prev.map((p, index) =>
                    index === i ? { ...p, value: e.target.value } : p
                  )
                )
              }
            />
          </div>
        ))}
        <div className="flex w-full gap-4">
          <Tip content="Add Parameter">
            <Button
              isIconOnly
              variant="tertiary"
              aria-label="Add Parameter"
              onPress={() =>
                setParameters((prev) => [...prev, { name: "", value: "" }])
              }
            >
              <FaCirclePlus />
            </Button>
          </Tip>
          <Tip wrap content="Remove Parameter">
            <Button
              isDisabled={parameters.length === 0}
              isIconOnly
              variant="tertiary"
              aria-label="Remove Parameter"
              onPress={() => setParameters((prev) => prev.slice(0, -1))}
            >
              <FaCircleMinus />
            </Button>
          </Tip>
          <Tip
            wrap
            content={
              isIncomplete
                ? "Must set host and model name"
                : isExisting
                  ? "Update Model"
                  : "Save as new Model"
            }
          >
            <Button
              isDisabled={isIncomplete}
              isIconOnly
              variant="tertiary"
              aria-label="Save Model"
              onPress={handleSubmit}
            >
              {isExisting ? <FaFloppyDisk /> : <FaFileCirclePlus />}
            </Button>
          </Tip>
          <Tip
            wrap
            content={isExisting ? "Delete Model" : "No existing model selected"}
          >
            <Button
              isDisabled={!isExisting}
              isIconOnly
              variant="tertiary"
              aria-label="Delete Model"
              onPress={handleDelete}
            >
              <FaRegTrashCan />
            </Button>
          </Tip>
        </div>
      </div>
    </Dialog>
  );
}
